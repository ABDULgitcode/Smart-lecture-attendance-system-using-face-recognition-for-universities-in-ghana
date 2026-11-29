import { Course, CourseOffering, Department, User, Venue } from '../models.js';
import { createUser } from './users.js';

export const PILOT_ACCOUNTS = {
  admin: { email: 'admin@ug.edu.gh', password: 'Admin12345' },
  hod: { email: 'hod@ug.edu.gh', password: 'Hod12345' },
  lecturer: { email: 'lecturer@ug.edu.gh', password: 'Lecturer12345' },
  students: {
    password: 'Student12345',
    emails: ['ama@ug.edu.gh', 'kojo@ug.edu.gh', 'efua@ug.edu.gh'],
  },
};

/**
 * Idempotent University of Ghana pilot seed. Safe to call repeatedly.
 * @returns {{ seeded: boolean, accounts: object }}
 */
export async function seedPilotData() {
  const existing = await User.findOne({ email: PILOT_ACCOUNTS.admin.email });
  if (existing) {
    return { seeded: false, accounts: PILOT_ACCOUNTS };
  }

  await createUser({
    role: 'admin',
    email: PILOT_ACCOUNTS.admin.email,
    password: PILOT_ACCOUNTS.admin.password,
    profile: { firstName: 'Abena', lastName: 'Admin', staffId: 'STAFF-001' },
  });
  const department = await Department.create({
    name: 'Computer Science',
    code: 'CS',
    facultyName: 'College of Basic and Applied Sciences',
  });
  await createUser({
    role: 'hod',
    email: PILOT_ACCOUNTS.hod.email,
    password: PILOT_ACCOUNTS.hod.password,
    profile: { firstName: 'Yaw', lastName: 'Mensah', staffId: 'STAFF-014', departmentId: department._id },
  });
  const lecturer = await createUser({
    role: 'lecturer',
    email: PILOT_ACCOUNTS.lecturer.email,
    password: PILOT_ACCOUNTS.lecturer.password,
    profile: { firstName: 'Akua', lastName: 'Boateng', staffId: 'STAFF-088', departmentId: department._id },
  });
  const students = [];
  const people = [
    ['Ama', 'Mensah', 'ama@ug.edu.gh', '10203040'],
    ['Kojo', 'Owusu', 'kojo@ug.edu.gh', '10203041'],
    ['Efua', 'Boateng', 'efua@ug.edu.gh', '10203042'],
  ];
  for (const [firstName, lastName, email, indexNumber] of people) {
    students.push(await createUser({
      role: 'student',
      email,
      password: PILOT_ACCOUNTS.students.password,
      profile: {
        firstName,
        lastName,
        indexNumber,
        programme: 'BSc Computer Science',
        level: 300,
        departmentId: department._id,
      },
    }));
  }
  const venue = await Venue.create({
    name: 'Nightingale Lecture Theatre',
    building: 'Legon',
    capacity: 300,
    geo: { type: 'Point', coordinates: [-0.1869, 5.6508] },
  });
  const course = await Course.create({
    code: 'CS 301',
    title: 'Introduction to Software Engineering',
    departmentId: department._id,
    creditHours: 3,
    rules: { lateAfterMinutes: 10, minAttendancePercent: 75 },
  });
  await CourseOffering.create({
    courseId: course._id,
    academicYear: '2026/2027',
    semester: 1,
    lecturerIds: [lecturer._id],
    studentIds: students.map((student) => student._id),
    timetable: [{ day: 'Mon', start: '08:00', end: '10:00', venueId: venue._id }],
  });

  return { seeded: true, accounts: PILOT_ACCOUNTS };
}
