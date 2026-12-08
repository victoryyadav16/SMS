import bcrypt from "bcryptjs";
import {
  createJsonId,
  getJsonDatabase,
  saveJsonDatabase
} from "../config/jsonStore.js";

const resourceMap = {
  students: { collection: "users", role: "Student", roles: ["Admin"], viewers: ["Admin", "Teacher"], fields: ["name", "email", "password", "phone", "class", "parent", "isActive"] },
  teachers: { collection: "users", role: "Teacher", roles: ["Admin"], viewers: ["Admin"], fields: ["name", "email", "password", "phone", "subjects", "assignedClasses", "isActive"] },
  parents: { collection: "users", role: "Parent", roles: ["Admin"], viewers: ["Admin"], fields: ["name", "email", "password", "phone", "children", "isActive"] },
  classes: { collection: "classes", roles: ["Admin"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["name", "section", "classTeacher", "subjects", "room"] },
  subjects: { collection: "subjects", roles: ["Admin"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["name", "code", "teacher", "classes"] },
  timetable: { collection: "timetable", roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["class", "subject", "teacher", "day", "startTime", "endTime", "room"] },
  attendance: { collection: "attendance", roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["student", "class", "date", "status", "note"] },
  exams: { collection: "exams", roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["title", "class", "subject", "examDate", "maxMarks", "results"] },
  fees: { collection: "fees", roles: ["Admin"], viewers: ["Admin", "Student", "Parent"], fields: ["student", "title", "amountDue", "amountPaid", "dueDate"] },
  notices: { collection: "notices", roles: ["Admin", "Teacher"], viewers: ["Admin", "Teacher", "Student", "Parent"], fields: ["title", "message", "targetRole"] }
};

const getId = (value) => value && typeof value === "object" ? value._id : value;
const sameId = (left, right) => String(getId(left) ?? "") === String(getId(right) ?? "");
const findRecord = (collection, id) => getJsonDatabase()[collection].find((item) => sameId(item._id, id));
const findUser = (id) => findRecord("users", id);
const findClass = (id) => findRecord("classes", id);
const findSubject = (id) => findRecord("subjects", id);
const unique = (values) => [...new Set(values.map((value) => String(getId(value))).filter(Boolean))];
const isDate = (value) => typeof value === "string" && !Number.isNaN(Date.parse(value));
const timestamp = () => new Date().toISOString();

function pickFields(source, fields) {
  return Object.fromEntries(fields.filter((field) => Object.hasOwn(source || {}, field)).map((field) => [field, source[field]]));
}

function publicUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

function userReference(id) {
  const user = findUser(id);
  return user ? { _id: user._id, name: user.name, email: user.email, role: user.role } : id;
}

function classReference(id) {
  const schoolClass = findClass(id);
  return schoolClass ? { ...schoolClass, classTeacher: schoolClass.classTeacher ? userReference(schoolClass.classTeacher) : null } : id;
}

function subjectReference(id) {
  const subject = findSubject(id);
  return subject ? { ...subject, teacher: subject.teacher ? userReference(subject.teacher) : null } : id;
}

function visibleClassesForUser(user) {
  if (user.role === "Student") return user.class ? [String(user.class)] : [];
  if (user.role === "Parent") {
    return unique((user.children || []).map(findUser).filter(Boolean).map((child) => child.class));
  }
  return (user.assignedClasses || []).map(String);
}

function visibleFilter(key, req) {
  const { role, _id: userId } = req.user;
  const db = getJsonDatabase();
  const children = (req.user.children || []).map(String);
  const classIds = visibleClassesForUser(req.user);
  return (item) => {
    if (key === "students") {
      return item.role === "Student" && (role === "Admin" || role === "Teacher" && classIds.includes(String(getId(item.class))));
    }
    if (key === "teachers" || key === "parents") return role === "Admin" && item.role === resourceMap[key].role;
    if (key === "notices") return role === "Admin" || item.targetRole === "All" || item.targetRole === role;
    if (role === "Admin") return true;
    if (role === "Teacher") {
      if (key === "classes") return classIds.includes(String(item._id));
      if (key === "subjects") return sameId(item.teacher, userId);
      if (["timetable", "attendance", "exams"].includes(key)) return classIds.includes(String(item.class));
    }
    if (role === "Student") {
      if (key === "classes") return sameId(item._id, req.user.class);
      if (key === "subjects") return (item.classes || []).some((id) => sameId(id, req.user.class));
      if (key === "timetable") return sameId(item.class, req.user.class);
      if (key === "attendance" || key === "fees") return sameId(item.student, userId);
      if (key === "exams") return (item.results || []).some((result) => sameId(result.student, userId));
    }
    if (role === "Parent") {
      if (key === "classes") return classIds.includes(String(item._id));
      if (key === "subjects") return (item.classes || []).some((id) => classIds.includes(String(id)));
      if (key === "timetable") return classIds.includes(String(item.class));
      if (key === "attendance" || key === "fees") return children.some((id) => sameId(item.student, id));
      if (key === "exams") return (item.results || []).some((result) => children.some((id) => sameId(result.student, id)));
    }
    return false;
  };
}

function populateItem(key, item, user) {
  const result = structuredClone(item);
  if (["students", "teachers", "parents"].includes(key)) {
    if (result.class) result.class = classReference(result.class);
    if (key === "students" && user.role === "Teacher") {
      return { _id: result._id, name: result.name, class: result.class || null };
    }
    if (result.parent) result.parent = userReference(result.parent);
    if (result.children) result.children = result.children.map(userReference);
    if (result.subjects) result.subjects = result.subjects.map(subjectReference);
    if (result.assignedClasses) result.assignedClasses = result.assignedClasses.map(classReference);
    return publicUser(result);
  }
  if (key === "classes") {
    if (result.classTeacher) result.classTeacher = userReference(result.classTeacher);
    result.subjects = (result.subjects || []).map(subjectReference);
  } else if (key === "subjects") {
    if (result.teacher) result.teacher = userReference(result.teacher);
    result.classes = (result.classes || []).map(classReference);
  } else if (key === "timetable") {
    result.class = classReference(result.class);
    result.subject = subjectReference(result.subject);
    result.teacher = userReference(result.teacher);
  } else if (key === "attendance") {
    result.student = userReference(result.student);
    result.class = classReference(result.class);
  } else if (key === "exams") {
    result.class = classReference(result.class);
    result.subject = subjectReference(result.subject);
    const childIds = user.role === "Parent" ? (user.children || []).map(String) : [String(user._id)];
    result.results = (result.results || [])
      .filter((entry) => user.role === "Admin" || user.role === "Teacher" || childIds.includes(String(entry.student)))
      .map((entry) => ({ ...entry, student: userReference(entry.student) }));
  } else if (key === "fees") {
    result.student = userReference(result.student);
  } else if (key === "notices") {
    result.author = userReference(result.author);
  }
  return result;
}

function validationError(res, message, status = 400) {
  res.status(status).json({ message });
}

function arrayFieldsError(data, fields) {
  const invalid = fields.find((field) => Object.hasOwn(data, field) && data[field] != null && !Array.isArray(data[field]));
  return invalid ? `${invalid} must be an array.` : null;
}

function validateUserLinks(key, data, existing) {
  const db = getJsonDatabase();
  if (key === "students" && data.class && !findClass(data.class)) return "The selected class was not found.";
  if (key === "students" && data.parent && findUser(data.parent)?.role !== "Parent") return "The linked parent account was not found.";
  if (key === "teachers") {
    if ((data.assignedClasses || []).some((id) => !findClass(id))) return "One or more assigned classes were not found.";
    if ((data.subjects || []).some((id) => !findSubject(id))) return "One or more assigned subjects were not found.";
  }
  if (key === "parents" && (data.children || []).some((id) => findUser(id)?.role !== "Student")) return "All linked children must be student accounts.";
  if (key === "classes") {
    if (data.classTeacher && findUser(data.classTeacher)?.role !== "Teacher") return "The class teacher account was not found.";
    if ((data.subjects || []).some((id) => !findSubject(id))) return "One or more class subjects were not found.";
    const name = String(data.name || existing?.name || "").trim();
    const section = String(data.section || existing?.section || "").trim();
    if (name && section && db.classes.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.section.toLowerCase() === section.toLowerCase() && !sameId(item._id, existing?._id))) {
      return "A class with that name and section already exists.";
    }
  }
  if (key === "subjects") {
    if (data.teacher && findUser(data.teacher)?.role !== "Teacher") return "The subject teacher account was not found.";
    if ((data.classes || []).some((id) => !findClass(id))) return "One or more subject classes were not found.";
    const code = String(data.code || existing?.code || "").trim().toUpperCase();
    if (code && db.subjects.some((item) => item.code.toLowerCase() === code.toLowerCase() && !sameId(item._id, existing?._id))) {
      return "A subject with that code already exists.";
    }
  }
  return null;
}

function validateResourceData(key, data, existing, req, res) {
  const requiredByResource = {
    students: ["name", "email"],
    teachers: ["name", "email"],
    parents: ["name", "email"],
    classes: ["name", "section"],
    subjects: ["name", "code"],
    timetable: ["class", "subject", "teacher", "day", "startTime", "endTime"],
    attendance: ["student", "class", "date", "status"],
    exams: ["title", "class", "subject", "examDate", "maxMarks"],
    fees: ["student", "title", "amountDue", "dueDate"],
    notices: ["title", "message"]
  };
  for (const field of requiredByResource[key] || []) {
    if ((data[field] ?? existing?.[field]) == null || (data[field] ?? existing?.[field]) === "") {
      validationError(res, `${field} is required.`);
      return false;
    }
  }

  const arrayError = arrayFieldsError(data, ["subjects", "assignedClasses", "children", "classes", "results"]);
  if (arrayError) {
    validationError(res, arrayError);
    return false;
  }

  if (["students", "teachers", "parents"].includes(key)) {
    if (data.name !== undefined) data.name = String(data.name).trim();
    const email = String(data.email ?? existing?.email ?? "").toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      validationError(res, "A valid email address is required.");
      return false;
    }
    if (data.email !== undefined) data.email = email;
    if (data.password !== undefined && typeof data.password !== "string") {
      validationError(res, "Password must be a string.");
      return false;
    }
    if (data.password !== undefined && data.password.length < 8) {
      validationError(res, "Password must be at least 8 characters.");
      return false;
    }
    const emailTaken = getJsonDatabase().users.some((user) =>
      user.email === email && !sameId(user._id, existing?._id)
    );
    if (emailTaken) {
      validationError(res, "A user with that email already exists.", 409);
      return false;
    }
    const linkError = validateUserLinks(key, data, existing);
    if (linkError) {
      validationError(res, linkError);
      return false;
    }
  }

  const db = getJsonDatabase();
  const classId = data.class || existing?.class;
  if (key === "attendance") {
    const student = findUser(data.student || existing?.student);
    if (!student || student.role !== "Student" || !sameId(student.class, classId)) {
      validationError(res, "Attendance must belong to a student in the selected class.");
      return false;
    }
    if (!isDate(data.date || existing?.date)) {
      validationError(res, "A valid attendance date is required.");
      return false;
    }
    if (!["Present", "Absent", "Late"].includes(data.status || existing?.status)) {
      validationError(res, "Status must be Present, Absent, or Late.");
      return false;
    }
    const attendanceDate = new Date(data.date || existing.date).toISOString().slice(0, 10);
    if (db.attendance.some((item) => sameId(item.student, student._id) && new Date(item.date).toISOString().slice(0, 10) === attendanceDate && !sameId(item._id, existing?._id))) {
      validationError(res, "Attendance for this student and date already exists.", 409);
      return false;
    }
  }
  if (key === "exams") {
    if (!findClass(classId) || !findSubject(data.subject || existing?.subject)) {
      validationError(res, "The selected class or subject was not found.");
      return false;
    }
    if (!isDate(data.examDate || existing?.examDate)) {
      validationError(res, "A valid exam date is required.");
      return false;
    }
    const maxMarks = Number(data.maxMarks ?? existing?.maxMarks);
    if (!Number.isFinite(maxMarks) || maxMarks < 1) {
      validationError(res, "Maximum marks must be at least 1.");
      return false;
    }
    data.maxMarks = maxMarks;
    const results = data.results || existing?.results || [];
    const resultIds = results.map((item) => String(getId(item.student)));
    if (resultIds.length !== new Set(resultIds).size) {
      validationError(res, "A student can only have one result per exam.");
      return false;
    }
    for (const result of results) {
      const student = findUser(result.student);
      if (!student || student.role !== "Student" || !sameId(student.class, classId)) {
        validationError(res, "Every exam result must belong to a student in the selected class.");
        return false;
      }
      if (!Number.isFinite(Number(result.obtainedMarks)) || Number(result.obtainedMarks) < 0 || Number(result.obtainedMarks) > maxMarks) {
        validationError(res, "Obtained marks must be between 0 and maximum marks.");
        return false;
      }
      result.obtainedMarks = Number(result.obtainedMarks);
    }
  }
  if (key === "fees") {
    const student = findUser(data.student || existing?.student);
    const amountDue = Number(data.amountDue ?? existing?.amountDue);
    const amountPaid = Number(data.amountPaid ?? existing?.amountPaid ?? 0);
    if (!student || student.role !== "Student") {
      validationError(res, "Fees must belong to a student account.");
      return false;
    }
    if (!Number.isFinite(amountDue) || amountDue < 0 || !Number.isFinite(amountPaid) || amountPaid < 0 || amountPaid > amountDue) {
      validationError(res, "Fee amounts must be valid and amount paid cannot exceed amount due.");
      return false;
    }
    if (!isDate(data.dueDate || existing?.dueDate)) {
      validationError(res, "A valid fee due date is required.");
      return false;
    }
    data.amountDue = amountDue;
    data.amountPaid = amountPaid;
    data.paymentStatus = amountPaid >= amountDue ? "Paid" : amountPaid > 0 ? "Partial" : "Pending";
  }
  if (key === "subjects") {
    if (data.code !== undefined) data.code = String(data.code).trim().toUpperCase();
    if (data.name !== undefined) data.name = String(data.name).trim();
  }
  if (key === "classes") {
    if (data.name !== undefined) data.name = String(data.name).trim();
    if (data.section !== undefined) data.section = String(data.section).trim();
  }
  if (key === "notices") {
    if (data.title !== undefined) data.title = String(data.title).trim();
    if (data.message !== undefined) data.message = String(data.message).trim();
  }
  if (key === "timetable") {
    const period = {
      class: classId,
      day: data.day || existing?.day,
      startTime: data.startTime || existing?.startTime,
      endTime: data.endTime || existing?.endTime
    };
    if (!findClass(period.class)) {
      validationError(res, "The selected class was not found. Choose an existing class.");
      return false;
    }
    if (!findSubject(data.subject || existing?.subject)) {
      validationError(res, "The selected subject was not found. Choose an existing subject.");
      return false;
    }
    if (findUser(data.teacher || existing?.teacher)?.role !== "Teacher") {
      validationError(res, "The selected teacher was not found. Choose an existing teacher.");
      return false;
    }
    if (!["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].includes(period.day) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(period.startTime) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(period.endTime) ||
      period.endTime <= period.startTime) {
      validationError(res, "Use a valid weekday and a period end time later than its start time.");
      return false;
    }
    const conflict = db.timetable.some((item) =>
      sameId(item.class, period.class) && item.day === period.day && !sameId(item._id, existing?._id) &&
      item.startTime < period.endTime && item.endTime > period.startTime
    );
    if (conflict) {
      validationError(res, "This period overlaps another class period.", 409);
      return false;
    }
  }
  if (key === "notices" && data.targetRole && !["All", "Admin", "Teacher", "Student", "Parent"].includes(data.targetRole)) {
    validationError(res, "Invalid notice audience.");
    return false;
  }
  return true;
}

function teacherOwnsClass(req, classId) {
  return (req.user.assignedClasses || []).some((id) => sameId(id, classId));
}

function canTeacherWrite(req, key, data, existing) {
  if (req.user.role !== "Teacher") return true;
  if (["attendance", "exams", "timetable"].includes(key) && !teacherOwnsClass(req, data.class || existing?.class)) return false;
  if (key === "notices" && data.targetRole && !["All", "Teacher"].includes(data.targetRole)) return false;
  if (key === "notices" && existing && !sameId(existing.author, req.user._id)) return false;
  return true;
}

function syncStudentParent(student, newParentId, previousParentId = student.parent) {
  if (previousParentId) {
    const oldParent = findUser(previousParentId);
    if (oldParent) oldParent.children = (oldParent.children || []).filter((id) => !sameId(id, student._id));
  }
  student.parent = newParentId || undefined;
  if (newParentId) {
    const newParent = findUser(newParentId);
    if (newParent && !(newParent.children || []).some((id) => sameId(id, student._id))) {
      newParent.children = [...(newParent.children || []), student._id];
    }
  }
}

function syncParentChildren(parent, childIds) {
  const db = getJsonDatabase();
  const newChildren = unique(childIds);
  for (const student of db.users.filter((user) => user.role === "Student" && (user.parent || (parent.children || []).some((id) => sameId(id, user._id))))) {
    if (sameId(student.parent, parent._id) || (parent.children || []).some((id) => sameId(id, student._id))) {
      if (!newChildren.includes(String(student._id)) && sameId(student.parent, parent._id)) student.parent = undefined;
    }
  }
  parent.children = newChildren;
  for (const studentId of newChildren) {
    const student = findUser(studentId);
    if (!student) continue;
    if (student.parent && !sameId(student.parent, parent._id)) {
      const previousParent = findUser(student.parent);
      if (previousParent) previousParent.children = (previousParent.children || []).filter((id) => !sameId(id, student._id));
    }
    student.parent = parent._id;
  }
}

export async function listJsonResource(req, res) {
  const { key } = req.params;
  const config = resourceMap[key];
  if (!config) return validationError(res, "Resource not found.", 404);
  if (!config.viewers.includes(req.user.role)) return validationError(res, "You do not have permission to view this resource.", 403);

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const predicate = visibleFilter(key, req);
  let items = getJsonDatabase()[config.collection].filter(predicate);
  if (config.role) items = items.filter((item) => item.role === config.role);
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase().slice(0, 100) : "";
  if (search && ["students", "teachers", "parents", "classes", "subjects"].includes(key)) {
    items = items.filter((item) => String(item.name || "").toLowerCase().includes(search));
  }
  if (req.user.role === "Admin") {
    if (req.query.class && ["timetable", "attendance", "exams"].includes(key)) items = items.filter((item) => sameId(item.class, req.query.class));
    if (req.query.student && ["attendance", "fees"].includes(key)) items = items.filter((item) => sameId(item.student, req.query.student));
  } else if (req.user.role === "Teacher" && req.query.class && ["timetable", "attendance", "exams"].includes(key) && teacherOwnsClass(req, req.query.class)) {
    items = items.filter((item) => sameId(item.class, req.query.class));
  }
  items = items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const total = items.length;
  const visible = items.slice((page - 1) * limit, page * limit).map((item) => populateItem(key, item, req.user));
  res.json({ items: visible, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function createJsonResource(req, res) {
  const { key } = req.params;
  const config = resourceMap[key];
  if (!config) return validationError(res, "Resource not found.", 404);
  if (!config.roles.includes(req.user.role)) return validationError(res, "You do not have permission to create this resource.", 403);

  const data = pickFields(req.body, config.fields);
  const arrayError = arrayFieldsError(data, ["subjects", "assignedClasses", "children", "classes", "results"]);
  if (arrayError) return validationError(res, arrayError);
  if (["students", "teachers", "parents"].includes(key)) {
    if (!data.name || !data.email || !data.password) return validationError(res, "Name, email, and password are required.");
    data.email = String(data.email).toLowerCase().trim();
    data.role = config.role;
    if (typeof data.password !== "string") return validationError(res, "Password must be a string.");
  }
  if (!canTeacherWrite(req, key, data, null)) return validationError(res, "You can only manage records for your assigned classes.", 403);
  if (req.user.role === "Teacher" && key === "timetable") data.teacher = req.user._id;
  if (key === "notices") {
    data.author = req.user._id;
    data.targetRole ||= "All";
  }
  if (!validateResourceData(key, data, null, req, res)) return;

  if (data.password) data.password = await bcrypt.hash(data.password, 12);
  const item = {
    ...data,
    _id: createJsonId(),
    createdAt: timestamp(),
    updatedAt: timestamp()
  };
  if (["students", "teachers", "parents"].includes(key)) {
    item.isActive = data.isActive ?? true;
    if (key === "parents") item.children = data.children || [];
  }
  if (key === "fees") item.paymentStatus = data.paymentStatus;
  if (key === "exams") item.results = data.results || [];
  const db = getJsonDatabase();
  db[config.collection].push(item);
  if (key === "students" && item.parent) syncStudentParent(item, item.parent);
  if (key === "parents" && item.children.length) syncParentChildren(item, item.children);
  await saveJsonDatabase();
  res.status(201).json({ item: populateItem(key, item, req.user) });
}

export async function updateJsonResource(req, res) {
  const { key, id } = req.params;
  const config = resourceMap[key];
  if (!config) return validationError(res, "Resource not found.", 404);
  if (!config.roles.includes(req.user.role)) return validationError(res, "You do not have permission to update this resource.", 403);
  const item = getJsonDatabase()[config.collection].find((entry) =>
    sameId(entry._id, id) && (!config.role || entry.role === config.role)
  );
  if (!item) return validationError(res, "Record not found.", 404);
  const data = pickFields(req.body, config.fields);
  const arrayError = arrayFieldsError(data, ["subjects", "assignedClasses", "children", "classes", "results"]);
  if (arrayError) return validationError(res, arrayError);
  if (data.email !== undefined) data.email = String(data.email).toLowerCase().trim();
  if (data.password !== undefined && typeof data.password !== "string") return validationError(res, "Password must be a string.");
  if (!canTeacherWrite(req, key, data, item)) return validationError(res, "You can only manage records for your assigned classes.", 403);
  if (req.user.role === "Teacher" && key === "timetable") data.teacher = req.user._id;
  if (!validateResourceData(key, data, item, req, res)) return;

  if (data.password) data.password = await bcrypt.hash(data.password, 12);
  const oldParentId = item.parent;
  const oldChildren = [...(item.children || [])];
  Object.assign(item, data, { updatedAt: timestamp() });
  if (["students", "teachers", "parents"].includes(key) && data.isActive === undefined) item.isActive ??= true;
  if (key === "students" && data.parent !== undefined && !sameId(oldParentId, data.parent)) syncStudentParent(item, data.parent, oldParentId);
  if (key === "parents" && data.children) {
    for (const childId of oldChildren.filter((child) => !data.children.some((newId) => sameId(child, newId)))) {
      const student = findUser(childId);
      if (student && sameId(student.parent, item._id)) student.parent = undefined;
    }
    syncParentChildren(item, data.children);
  }
  await saveJsonDatabase();
  res.json({ item: populateItem(key, item, req.user) });
}

export async function deleteJsonResource(req, res) {
  const { key, id } = req.params;
  const config = resourceMap[key];
  if (!config) return validationError(res, "Resource not found.", 404);
  if (!config.roles.includes(req.user.role)) return validationError(res, "You do not have permission to delete this resource.", 403);
  const db = getJsonDatabase();
  const index = db[config.collection].findIndex((entry) =>
    sameId(entry._id, id) && (!config.role || entry.role === config.role)
  );
  if (index < 0) return validationError(res, "Record not found.", 404);
  const item = db[config.collection][index];
  if (!canTeacherWrite(req, key, {}, item)) return validationError(res, "You can only manage records for your assigned classes.", 403);
  if (req.user.role === "Teacher" && key === "notices" && !sameId(item.author, req.user._id)) {
    return validationError(res, "You can only delete notices you created.", 403);
  }
  db[config.collection].splice(index, 1);
  if (key === "students" && item.parent) {
    const parent = findUser(item.parent);
    if (parent) parent.children = (parent.children || []).filter((child) => !sameId(child, item._id));
  }
  if (key === "parents") {
    for (const childId of item.children || []) {
      const child = findUser(childId);
      if (child && sameId(child.parent, item._id)) child.parent = undefined;
    }
  }
  await saveJsonDatabase();
  res.json({ message: "Record deleted." });
}

function byDateDescending(items, field) {
  return items.sort((a, b) => String(b[field] || "").localeCompare(String(a[field] || "")));
}

function monthKey(date) {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
}

export async function jsonDashboard(req, res) {
  const db = getJsonDatabase();
  const role = req.user.role;
  if (role === "Admin") {
    const start = new Date();
    start.setDate(1);
    start.setMonth(start.getMonth() - 6);
    const attendanceByMonth = new Map();
    for (const row of db.attendance) {
      if (new Date(row.date) < start) continue;
      const key = monthKey(row.date);
      const current = attendanceByMonth.get(key) || { total: 0, attended: 0 };
      current.total += 1;
      if (row.status === "Present" || row.status === "Late") current.attended += 1;
      attendanceByMonth.set(key, current);
    }
    const learningByMonth = new Map();
    for (const exam of db.exams) {
      if (new Date(exam.examDate) < start) continue;
      const key = monthKey(exam.examDate);
      const scores = learningByMonth.get(key) || [];
      for (const result of exam.results || []) scores.push(Number(result.obtainedMarks) / Number(exam.maxMarks) * 100);
      learningByMonth.set(key, scores);
    }
    const attendanceTrend = [...attendanceByMonth.keys()].sort().map((key) => {
      const attendance = attendanceByMonth.get(key);
      const scores = learningByMonth.get(key) || [];
      const date = new Date(`${key}-15T12:00:00Z`);
      return {
        month: new Intl.DateTimeFormat("en", { month: "short" }).format(date),
        attendance: Math.round(attendance.attended / attendance.total * 100),
        learningProgress: scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null
      };
    });
    const outstandingFees = db.fees.reduce((sum, fee) => sum + Math.max(0, fee.amountDue - fee.amountPaid), 0);
    return res.json({
      stats: {
        students: db.users.filter((user) => user.role === "Student" && user.isActive).length,
        teachers: db.users.filter((user) => user.role === "Teacher" && user.isActive).length,
        classes: db.classes.length,
        outstandingFees
      },
      attendanceTrend,
      notices: byDateDescending(db.notices, "createdAt").slice(0, 5).map((item) => populateItem("notices", item, req.user))
    });
  }

  if (role === "Teacher") {
    const classIds = (req.user.assignedClasses || []).map(String);
    return res.json({
      stats: {},
      timetable: db.timetable.filter((item) => sameId(item.teacher, req.user._id)).sort((a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime)).map((item) => populateItem("timetable", item, req.user)),
      attendance: byDateDescending(db.attendance.filter((item) => classIds.includes(String(item.class))), "date").slice(0, 30).map((item) => populateItem("attendance", item, req.user)),
      exams: db.exams.filter((item) => classIds.includes(String(item.class))).slice(0, 20).map((item) => populateItem("exams", item, req.user)),
      notices: byDateDescending(db.notices.filter((item) => item.targetRole === "All" || item.targetRole === "Teacher"), "createdAt").slice(0, 10).map((item) => populateItem("notices", item, req.user))
    });
  }

  const childIds = role === "Parent" ? (req.user.children || []).map(String) : [String(req.user._id)];
  const classIds = visibleClassesForUser(req.user);
  const attendance = byDateDescending(db.attendance.filter((item) => childIds.some((id) => sameId(item.student, id))), "date").slice(0, 30);
  const exams = db.exams.filter((exam) => (exam.results || []).some((result) => childIds.some((id) => sameId(result.student, id)))).slice(0, 20);
  const fees = byDateDescending(db.fees.filter((fee) => childIds.some((id) => sameId(fee.student, id))), "dueDate").slice(0, 20);
  return res.json({
    stats: {},
    attendance: attendance.map((item) => populateItem("attendance", item, req.user)),
    exams: exams.map((item) => populateItem("exams", item, req.user)),
    fees: fees.map((item) => populateItem("fees", item, req.user)),
    notices: byDateDescending(db.notices.filter((item) => item.targetRole === "All" || item.targetRole === role), "createdAt").slice(0, 10).map((item) => populateItem("notices", item, req.user)),
    timetable: db.timetable.filter((item) => classIds.includes(String(item.class))).sort((a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime)).slice(0, 30).map((item) => populateItem("timetable", item, req.user))
  });
}
