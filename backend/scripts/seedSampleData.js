import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import SchoolClass from "../src/models/SchoolClass.js";
import Subject from "../src/models/Subject.js";
import Timetable from "../src/models/Timetable.js";
import Attendance from "../src/models/Attendance.js";
import Exam from "../src/models/Exam.js";
import Fee from "../src/models/Fee.js";
import Notice from "../src/models/Notice.js";

const ids = Object.fromEntries([
  "admin", "teacherA", "teacherB", "parent",
  "studentA1", "studentA2", "studentB1", "studentB2",
  "classA", "classB", "math", "english", "science", "history"
].map((key) => [key, new mongoose.Types.ObjectId()]));

const monthDate = (monthOffset, day = 10) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthOffset, day));
};

async function seedSampleData() {
  if (process.env.DB_DRIVER !== "mongo") {
    throw new Error("Set DB_DRIVER=mongo in backend/.env before loading sample data.");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Sample data can only be loaded outside production.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI in backend/.env before loading sample data.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const sampleEmails = [
      "admin@northstar.demo",
      "maya.chen@northstar.demo",
      "noah.patel@northstar.demo",
      "olivia.brooks@northstar.demo",
      "ava.brooks@northstar.demo",
      "liam.brooks@northstar.demo",
      "ella.ross@northstar.demo",
      "ethan.ross@northstar.demo"
    ];
    const [existingUsers, existingClasses, existingSubjects] = await Promise.all([
      User.exists({ email: { $in: sampleEmails } }),
      SchoolClass.exists({
        $or: [
          { name: "Grade 6", section: "A" },
          { name: "Grade 7", section: "A" }
        ]
      }),
      Subject.exists({ code: { $in: ["MATH-06", "ENG-06", "SCI-06", "HIST-06"] } })
    ]);

    if (existingUsers || existingClasses || existingSubjects) {
      throw new Error("Sample records already exist. Use an empty test database to avoid duplicates.");
    }

    const password = "DemoPass123!";
    await User.create([
      { _id: ids.admin, name: "Northstar Administrator", email: sampleEmails[0], password, role: "Admin", phone: "555-0100" },
      {
        _id: ids.teacherA, name: "Maya Chen", email: sampleEmails[1], password, role: "Teacher",
        phone: "555-0101", subjects: [ids.math, ids.science], assignedClasses: [ids.classA, ids.classB]
      },
      {
        _id: ids.teacherB, name: "Noah Patel", email: sampleEmails[2], password, role: "Teacher",
        phone: "555-0102", subjects: [ids.english, ids.history], assignedClasses: [ids.classA, ids.classB]
      },
      {
        _id: ids.parent, name: "Olivia Brooks", email: sampleEmails[3], password, role: "Parent",
        phone: "555-0103", children: [ids.studentA1, ids.studentA2]
      },
      {
        _id: ids.studentA1, name: "Ava Brooks", email: sampleEmails[4], password, role: "Student",
        phone: "555-0104", class: ids.classA, parent: ids.parent
      },
      {
        _id: ids.studentA2, name: "Liam Brooks", email: sampleEmails[5], password, role: "Student",
        phone: "555-0105", class: ids.classA, parent: ids.parent
      },
      {
        _id: ids.studentB1, name: "Ella Ross", email: sampleEmails[6], password, role: "Student",
        phone: "555-0106", class: ids.classB
      },
      {
        _id: ids.studentB2, name: "Ethan Ross", email: sampleEmails[7], password, role: "Student",
        phone: "555-0107", class: ids.classB
      }
    ]);

    await SchoolClass.create([
      {
        _id: ids.classA, name: "Grade 6", section: "A", classTeacher: ids.teacherA,
        subjects: [ids.math, ids.english, ids.science], room: "Room 201"
      },
      {
        _id: ids.classB, name: "Grade 7", section: "A", classTeacher: ids.teacherB,
        subjects: [ids.math, ids.english, ids.history], room: "Room 202"
      }
    ]);

    await Subject.create([
      { _id: ids.math, name: "Mathematics", code: "MATH-06", teacher: ids.teacherA, classes: [ids.classA, ids.classB] },
      { _id: ids.english, name: "English", code: "ENG-06", teacher: ids.teacherB, classes: [ids.classA, ids.classB] },
      { _id: ids.science, name: "Science", code: "SCI-06", teacher: ids.teacherA, classes: [ids.classA] },
      { _id: ids.history, name: "History", code: "HIST-06", teacher: ids.teacherB, classes: [ids.classB] }
    ]);

    await Timetable.create([
      { class: ids.classA, subject: ids.math, teacher: ids.teacherA, day: "Monday", startTime: "09:00", endTime: "09:45", room: "Room 201" },
      { class: ids.classA, subject: ids.english, teacher: ids.teacherB, day: "Monday", startTime: "10:00", endTime: "10:45", room: "Room 201" },
      { class: ids.classA, subject: ids.science, teacher: ids.teacherA, day: "Tuesday", startTime: "09:00", endTime: "09:45", room: "Science Lab" },
      { class: ids.classB, subject: ids.math, teacher: ids.teacherA, day: "Monday", startTime: "09:00", endTime: "09:45", room: "Room 202" },
      { class: ids.classB, subject: ids.english, teacher: ids.teacherB, day: "Monday", startTime: "10:00", endTime: "10:45", room: "Room 202" },
      { class: ids.classB, subject: ids.history, teacher: ids.teacherB, day: "Tuesday", startTime: "09:00", endTime: "09:45", room: "Room 202" }
    ]);

    const students = [
      { id: ids.studentA1, classId: ids.classA },
      { id: ids.studentA2, classId: ids.classA },
      { id: ids.studentB1, classId: ids.classB },
      { id: ids.studentB2, classId: ids.classB }
    ];
    const statuses = ["Present", "Present", "Late", "Absent", "Present", "Present"];
    await Attendance.create(students.flatMap(({ id: student, classId }) =>
      statuses.map((status, index) => ({
        student,
        class: classId,
        date: monthDate(index - 5, 10 + index),
        status
      }))
    ));

    await Exam.create([
      {
        title: "Mathematics Monthly Assessment", class: ids.classA, subject: ids.math,
        examDate: monthDate(-1, 18), maxMarks: 100,
        results: [
          { student: ids.studentA1, obtainedMarks: 88, remarks: "Strong problem solving" },
          { student: ids.studentA2, obtainedMarks: 76, remarks: "Good progress" }
        ]
      },
      {
        title: "History Unit Quiz", class: ids.classB, subject: ids.history,
        examDate: monthDate(0, 18), maxMarks: 50,
        results: [
          { student: ids.studentB1, obtainedMarks: 43 },
          { student: ids.studentB2, obtainedMarks: 39 }
        ]
      }
    ]);

    await Fee.create([
      { student: ids.studentA1, title: "Term 1 Tuition", amountDue: 1200, amountPaid: 1200, dueDate: monthDate(0, 25) },
      { student: ids.studentA2, title: "Term 1 Tuition", amountDue: 1200, amountPaid: 600, dueDate: monthDate(0, 25) },
      { student: ids.studentB1, title: "Term 1 Tuition", amountDue: 1250, amountPaid: 0, dueDate: monthDate(1, 5) },
      { student: ids.studentB2, title: "Term 1 Tuition", amountDue: 1250, amountPaid: 1000, dueDate: monthDate(1, 5) }
    ]);

    await Notice.create([
      {
        title: "Welcome to the new term",
        message: "Classes begin this week. Please check the timetable for your class.",
        targetRole: "All",
        author: ids.admin
      },
      {
        title: "Library orientation",
        message: "Grade 6 students will attend library orientation on Friday.",
        targetRole: "Student",
        author: ids.admin
      }
    ]);

    console.log("Sample data loaded: 8 users, 2 classes, 4 subjects, 6 timetable entries, 24 attendance records, 2 exams, 4 fees, and 2 notices.");
    console.log(`Demo login password for all sample users: ${password}`);
    console.log(`Demo accounts: ${sampleEmails.join(", ")}`);
  } finally {
    await mongoose.disconnect();
  }
}

seedSampleData().catch((error) => {
  console.error("Sample data import failed:", error);
  process.exitCode = 1;
});
