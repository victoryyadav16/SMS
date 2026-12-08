import User from "../models/User.js";
import SchoolClass from "../models/SchoolClass.js";
import Subject from "../models/Subject.js";
import Timetable from "../models/Timetable.js";
import Attendance from "../models/Attendance.js";
import Exam from "../models/Exam.js";
import Fee from "../models/Fee.js";
import Notice from "../models/Notice.js";

const resources = {
  students: { model: User, roles: ["Admin"], viewers: ["Admin", "Teacher"], query: { role: "Student" }, fields: ["name", "email", "password", "phone", "class", "parent", "isActive"] },
  teachers: { model: User, roles: ["Admin"], viewers: ["Admin"], query: { role: "Teacher" }, fields: ["name", "email", "password", "phone", "subjects", "assignedClasses", "isActive"] },
  parents: { model: User, roles: ["Admin"], viewers: ["Admin"], query: { role: "Parent" }, fields: ["name", "email", "password", "phone", "children", "isActive"] },
  classes: { model: SchoolClass, roles: ["Admin"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["name", "section", "classTeacher", "subjects", "room"] },
  subjects: { model: Subject, roles: ["Admin"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["name", "code", "teacher", "classes"] },
  timetable: { model: Timetable, roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["class", "subject", "teacher", "day", "startTime", "endTime", "room"] },
  attendance: { model: Attendance, roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["student", "class", "date", "status", "note"] },
  exams: { model: Exam, roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["title", "class", "subject", "examDate", "maxMarks", "results"] },
  fees: { model: Fee, roles: ["Admin"], viewers: ["Admin", "Student", "Parent"], fields: ["student", "title", "amountDue", "amountPaid", "dueDate"] },
  notices: { model: Notice, roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["title", "message", "targetRole"] }
};

const populated = {
  students: "class parent",
  teachers: "subjects assignedClasses",
  parents: "children",
  classes: "classTeacher subjects",
  subjects: "teacher classes",
  timetable: "class subject teacher",
  attendance: "student class",
  exams: "class subject results.student",
  fees: "student",
  notices: "author"
};
const pageSize = 50;

async function accessFilter(key, req) {
  const filter = { ...(resources[key].query || {}) };
  if (req.user.role === "Student") {
    if (["attendance", "fees"].includes(key)) filter.student = req.user._id;
    if (key === "exams") filter["results.student"] = req.user._id;
    if (key === "notices") filter.targetRole = { $in: ["All", "Student"] };
    if (["classes", "subjects", "timetable"].includes(key)) {
      const classId = req.user.class;
      if (key === "classes") filter._id = classId || { $in: [] };
      if (key === "subjects") filter.classes = classId || { $in: [] };
      if (key === "timetable") filter.class = classId || { $in: [] };
    }
  } else if (req.user.role === "Parent") {
    const childIds = req.user.children || [];
    const children = await User.find({ _id: { $in: childIds }, role: "Student" }).select("class");
    const classIds = children.map((child) => child.class).filter(Boolean);
    if (["attendance", "fees"].includes(key)) filter.student = { $in: childIds };
    if (key === "exams") filter["results.student"] = { $in: childIds };
    if (key === "notices") filter.targetRole = { $in: ["All", "Parent"] };
    if (["classes", "subjects", "timetable"].includes(key)) {
      const classId = { $in: classIds };
      if (key === "classes") filter._id = classId;
      if (key === "subjects") filter.classes = classId;
      if (key === "timetable") filter.class = classId;
    }
  } else if (req.user.role === "Teacher") {
    if (key === "students") filter.class = { $in: req.user.assignedClasses || [] };
    if (["timetable", "attendance", "exams"].includes(key)) {
      filter.class = { $in: req.user.assignedClasses || [] };
    }
    if (key === "classes") filter._id = { $in: req.user.assignedClasses || [] };
    if (key === "subjects") filter.teacher = req.user._id;
    if (key === "notices") filter.targetRole = { $in: ["All", "Teacher"] };
  }
  return filter;
}

function cleanBody(body, fields) {
  return Object.fromEntries(fields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]));
}

function validateArrayFields(data, fields) {
  for (const field of fields) {
    if (Object.hasOwn(data, field) && data[field] != null && !Array.isArray(data[field])) {
      return `${field} must be an array.`;
    }
  }
  return null;
}

async function assignChildrenToParent(parentId, childIds) {
  const existingLinks = await User.find({
    _id: { $in: childIds },
    role: "Student",
    parent: { $exists: true, $ne: parentId }
  }).select("parent");
  const previousParents = [...new Set(existingLinks.map((child) => child.parent?.toString()).filter(Boolean))];
  await Promise.all(previousParents.map((id) =>
    User.updateOne({ _id: id, role: "Parent" }, { $pull: { children: { $in: childIds } } })
  ));
  await User.updateMany({ _id: { $in: childIds }, role: "Student" }, { $set: { parent: parentId } });
}

function teacherOwnsClass(req, classId) {
  return (req.user.assignedClasses || []).some((id) => id.toString() === String(classId));
}

function teacherWriteAllowed(req, key, data, existing = null) {
  if (req.user.role !== "Teacher") return true;
  if (["attendance", "exams", "timetable"].includes(key)) {
    const classId = data.class || existing?.class;
    if (!classId || !teacherOwnsClass(req, classId)) return false;
  }
  if (key === "notices" && data.targetRole && !["All", "Teacher"].includes(data.targetRole)) return false;
  return true;
}

function filterExamResults(exam, studentIds) {
  const result = exam.toObject();
  const visibleIds = studentIds.map((id) => id.toString());
  result.results = result.results.filter((entry) => visibleIds.includes(entry.student?._id?.toString() || entry.student?.toString()));
  return result;
}

async function validateClassRecords(key, data, existing = null) {
  const classId = data.class || existing?.class;
  if (key === "fees") {
    const studentId = data.student || existing?.student;
    if (!await User.exists({ _id: studentId, role: "Student" })) return "Fees must belong to a student account.";
  }
  if (["timetable", "exams"].includes(key)) {
    const subjectId = data.subject || existing?.subject;
    if (!await SchoolClass.exists({ _id: classId })) return "The selected class was not found.";
    if (!await Subject.exists({ _id: subjectId })) return "The selected subject was not found.";
  }
  if (key === "timetable") {
    const teacherId = data.teacher || existing?.teacher;
    if (!await User.exists({ _id: teacherId, role: "Teacher" })) return "The selected teacher account was not found.";
  }
  if (key === "attendance") {
    const studentId = data.student || existing?.student;
    const student = await User.findOne({ _id: studentId, role: "Student", class: classId }).select("_id");
    if (!student) return "Attendance must belong to a student in the selected class.";
  }
  if (key === "exams" && (data.results || data.class)) {
    const results = data.results || existing?.results || [];
    const ids = results.map((result) => result.student);
    if (ids.length !== new Set(ids.map(String)).size) return "A student can only have one result per exam.";
    const studentCount = ids.length ? await User.countDocuments({ _id: { $in: ids }, role: "Student", class: classId }) : 0;
    if (studentCount !== new Set(ids.map(String)).size) return "Every exam result must belong to a student in the selected class.";
    const maxMarks = data.maxMarks || existing?.maxMarks;
    if (maxMarks && results.some((result) => result.obtainedMarks > maxMarks)) return "Obtained marks cannot exceed maximum marks.";
  }
  return null;
}

export async function listResource(req, res) {
  const { key } = req.params;
  const resource = resources[key];
  if (!resource) return res.status(404).json({ message: "Resource not found." });
  if (!resource.viewers.includes(req.user.role)) {
    return res.status(403).json({ message: "You do not have permission to view this resource." });
  }
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(pageSize, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const filter = await accessFilter(key, req);
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
  if (search && ["students", "teachers", "parents"].includes(key)) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (search && ["classes", "subjects"].includes(key)) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (req.user.role === "Admin") {
    if (req.query.class && ["timetable", "attendance", "exams"].includes(key)) filter.class = req.query.class;
    if (req.query.student && ["attendance", "fees"].includes(key)) filter.student = req.query.student;
  } else if (req.user.role === "Teacher" && req.query.class &&
    ["timetable", "attendance", "exams"].includes(key) && teacherOwnsClass(req, req.query.class)) {
    filter.class = req.query.class;
  }

  const [items, total] = await Promise.all([
    resource.model.find(filter).select(key === "students" && req.user.role === "Teacher"
      ? "name class"
      : ["students", "teachers", "parents"].includes(key) ? "-password" : undefined)
      .populate(key === "students" && req.user.role === "Teacher"
        ? { path: "class", select: "name section" }
        : populated[key])
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    resource.model.countDocuments(filter)
  ]);
  const visibleItems = key === "exams" && ["Student", "Parent"].includes(req.user.role)
    ? items.map((item) => filterExamResults(item, req.user.role === "Student" ? [req.user._id] : req.user.children || []))
    : items;
  res.json({ items: visibleItems, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function createResource(req, res) {
  const resource = resources[req.params.key];
  if (!resource) return res.status(404).json({ message: "Resource not found." });
  if (!resource.roles.includes(req.user.role)) return res.status(403).json({ message: "You do not have permission to create this resource." });
  const data = cleanBody(req.body, resource.fields);
  const arrayError = validateArrayFields(data, ["subjects", "assignedClasses", "children", "classes", "results"]);
  if (arrayError) return res.status(400).json({ message: arrayError });
  if (["students", "teachers", "parents"].includes(req.params.key)) {
    if (!data.name || !data.email || !data.password) return res.status(400).json({ message: "Name, email, and password are required." });
    data.role = req.params.key === "students" ? "Student" : req.params.key === "teachers" ? "Teacher" : "Parent";
    if (data.parent && !await User.exists({ _id: data.parent, role: "Parent" })) {
      return res.status(400).json({ message: "The linked parent account was not found." });
    }
    if (data.children?.length) {
      const count = await User.countDocuments({ _id: { $in: data.children }, role: "Student" });
      if (count !== new Set(data.children.map(String)).size) return res.status(400).json({ message: "All linked children must be student accounts." });
    }
  }
  if (!teacherWriteAllowed(req, req.params.key, data)) return res.status(403).json({ message: "You can only manage records for your assigned classes." });
  if (req.user.role === "Teacher" && req.params.key === "timetable") data.teacher = req.user._id;
  const validationMessage = await validateClassRecords(req.params.key, data);
  if (validationMessage) return res.status(400).json({ message: validationMessage });
  if (req.params.key === "notices") data.author = req.user._id;
  const item = await resource.model.create(data);
  const responseItem = item.toObject();
  if (["students", "teachers", "parents"].includes(req.params.key)) delete responseItem.password;
  if (req.params.key === "students" && item.parent) {
    await User.updateOne({ _id: item.parent, role: "Parent" }, { $addToSet: { children: item._id } });
  }
  if (req.params.key === "parents" && item.children.length) {
    await assignChildrenToParent(item._id, item.children);
  }
  res.status(201).json({ item: responseItem });
}

export async function updateResource(req, res) {
  const resource = resources[req.params.key];
  if (!resource) return res.status(404).json({ message: "Resource not found." });
  if (!resource.roles.includes(req.user.role)) return res.status(403).json({ message: "You do not have permission to update this resource." });
  if (["students", "teachers", "parents"].includes(req.params.key)) {
    const expectedRole = req.params.key === "students" ? "Student" : req.params.key === "teachers" ? "Teacher" : "Parent";
    const user = await User.findOne({ _id: req.params.id, role: expectedRole });
    if (!user) return res.status(404).json({ message: "Record not found." });
    const data = cleanBody(req.body, resource.fields);
    const arrayError = validateArrayFields(data, ["subjects", "assignedClasses", "children", "classes", "results"]);
    if (arrayError) return res.status(400).json({ message: arrayError });
    if (data.parent && !await User.exists({ _id: data.parent, role: "Parent" })) {
      return res.status(400).json({ message: "The linked parent account was not found." });
    }
    if (data.children) {
      const count = await User.countDocuments({ _id: { $in: data.children }, role: "Student" });
      if (count !== new Set(data.children.map(String)).size) return res.status(400).json({ message: "All linked children must be student accounts." });
    }
    const oldParent = user.parent;
    const oldChildren = user.children || [];
    Object.assign(user, data);
    await user.save();
    if (expectedRole === "Student" && data.parent !== undefined && String(oldParent || "") !== String(data.parent || "")) {
      if (oldParent) await User.updateOne({ _id: oldParent }, { $pull: { children: user._id } });
      if (data.parent) await User.updateOne({ _id: data.parent }, { $addToSet: { children: user._id } });
    }
    if (expectedRole === "Parent" && data.children) {
      const removedChildren = oldChildren.filter((childId) => !data.children.some((newId) => String(newId) === String(childId)));
      await User.updateMany({ _id: { $in: removedChildren }, role: "Student", parent: user._id }, { $unset: { parent: "" } });
      await assignChildrenToParent(user._id, data.children);
    }
    const responseUser = user.toObject();
    delete responseUser.password;
    return res.json({ item: responseUser });
  }
  const existing = await resource.model.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Record not found." });
  const data = cleanBody(req.body, resource.fields);
  const arrayError = validateArrayFields(data, ["subjects", "assignedClasses", "children", "classes", "results"]);
  if (arrayError) return res.status(400).json({ message: arrayError });
  if (!teacherWriteAllowed(req, req.params.key, data, existing)) return res.status(403).json({ message: "You can only manage records for your assigned classes." });
  const validationMessage = await validateClassRecords(req.params.key, data, existing);
  if (validationMessage) return res.status(400).json({ message: validationMessage });
  if (req.user.role === "Teacher" && req.params.key === "timetable") data.teacher = req.user._id;
  if (req.params.key === "notices" && req.user.role === "Teacher" && existing.author.toString() !== req.user.id) {
    return res.status(403).json({ message: "You can only update notices you created." });
  }
  Object.assign(existing, data);
  const item = await existing.save();
  res.json({ item });
}

export async function deleteResource(req, res) {
  const resource = resources[req.params.key];
  if (!resource) return res.status(404).json({ message: "Resource not found." });
  if (!resource.roles.includes(req.user.role)) return res.status(403).json({ message: "You do not have permission to delete this resource." });
  const query = ["students", "teachers", "parents"].includes(req.params.key)
    ? { _id: req.params.id, role: req.params.key === "students" ? "Student" : req.params.key === "teachers" ? "Teacher" : "Parent" }
    : { _id: req.params.id };
  if (req.user.role === "Teacher") {
    const existing = await resource.model.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Record not found." });
    if (!teacherWriteAllowed(req, req.params.key, {}, existing)) return res.status(403).json({ message: "You can only manage records for your assigned classes." });
    if (req.params.key === "notices" && existing.author.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only delete notices you created." });
    }
  }
  const item = await resource.model.findOneAndDelete(query);
  if (!item) return res.status(404).json({ message: "Record not found." });
  if (req.params.key === "students" && item.parent) await User.updateOne({ _id: item.parent }, { $pull: { children: item._id } });
  if (req.params.key === "parents") await User.updateMany({ _id: { $in: item.children }, role: "Student", parent: item._id }, { $unset: { parent: "" } });
  res.json({ message: "Record deleted." });
}

export async function dashboard(req, res) {
  const role = req.user.role;
  if (role === "Admin") {
    const trendStart = new Date();
    trendStart.setDate(1);
    trendStart.setMonth(trendStart.getMonth() - 6);
    const [students, teachers, classes, outstandingFees, recentNotices, attendanceTrend, learningTrend] = await Promise.all([
      User.countDocuments({ role: "Student", isActive: true }),
      User.countDocuments({ role: "Teacher", isActive: true }),
      SchoolClass.countDocuments(),
      Fee.aggregate([{ $match: { paymentStatus: { $ne: "Paid" } } }, { $group: { _id: null, amount: { $sum: { $subtract: ["$amountDue", "$amountPaid"] } } } }]),
      Notice.find().sort({ createdAt: -1 }).limit(5).populate("author", "name"),
      Attendance.aggregate([
        { $match: { date: { $gte: trendStart } } },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
          total: { $sum: 1 },
          attended: { $sum: { $cond: [{ $in: ["$status", ["Present", "Late"]] }, 1, 0] } }
        } },
        { $sort: { _id: 1 } }
      ]),
      Exam.aggregate([
        { $match: { examDate: { $gte: trendStart } } },
        { $unwind: "$results" },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$examDate" } },
          learningProgress: { $avg: { $multiply: [{ $divide: ["$results.obtainedMarks", "$maxMarks"] }, 100] } }
        } },
        { $sort: { _id: 1 } }
      ])
    ]);
    const progressByMonth = new Map(learningTrend.map((entry) => [entry._id, entry.learningProgress]));
    const trend = attendanceTrend.map((entry) => ({
      month: new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(`${entry._id}-15T12:00:00Z`)),
      attendance: Math.round((entry.attended / entry.total) * 100),
      learningProgress: progressByMonth.has(entry._id) ? Math.round(progressByMonth.get(entry._id)) : null
    }));
    return res.json({
      stats: { students, teachers, classes, outstandingFees: outstandingFees[0]?.amount || 0 },
      attendanceTrend: trend,
      notices: recentNotices
    });
  }
  if (role === "Teacher") {
    const [timetable, attendance, exams, notices] = await Promise.all([
      Timetable.find({ teacher: req.user._id }).populate("class subject").sort({ day: 1, startTime: 1 }).limit(30),
      Attendance.find({ class: { $in: req.user.assignedClasses || [] } }).sort({ date: -1 }).limit(30).populate("student class", "name section"),
      Exam.find({ class: { $in: req.user.assignedClasses || [] } }).populate("subject", "name").populate("class", "name section").limit(20),
      Notice.find({ targetRole: { $in: ["All", "Teacher"] } }).sort({ createdAt: -1 }).limit(10)
    ]);
    return res.json({ stats: {}, attendance, exams, notices, timetable });
  }
  const childIds = role === "Parent" ? req.user.children : [req.user._id];
  const children = role === "Parent" ? await User.find({ _id: { $in: childIds }, role: "Student" }).select("class") : [];
  const classIds = role === "Parent" ? children.map((child) => child.class).filter(Boolean) : [req.user.class].filter(Boolean);
  const [attendance, exams, fees, notices, timetable] = await Promise.all([
    Attendance.find({ student: { $in: childIds } }).sort({ date: -1 }).limit(30).populate("class", "name section"),
    Exam.find({ "results.student": { $in: childIds } }).populate("subject", "name").populate("class", "name section").limit(20),
    Fee.find({ student: { $in: childIds } }).sort({ dueDate: 1 }).limit(20),
    Notice.find({ targetRole: { $in: ["All", role] } }).sort({ createdAt: -1 }).limit(10),
    Timetable.find({ class: { $in: classIds } }).populate("subject teacher").sort({ day: 1, startTime: 1 }).limit(30)
  ]);
  const visibleExams = exams.map((exam) => filterExamResults(exam, childIds));
  res.json({ stats: {}, attendance, exams: visibleExams, fees, notices, timetable });
}
