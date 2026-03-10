export interface Batch {
  id: string;
  name: string;
  academicYear: string;
  description?: string;
  teacherId: string;
  subjectId?: string; // Link to global subject
  createdAt: string;
}

export interface Student {
  id: string;
  name: string;
  rollNumber: string;
  batchId: string;
  contactInfo?: string;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  isGlobal?: boolean;
  weight: number;
  description?: string;
  curriculumType?: string;
  createdAt: string;
}

export interface Chapter {
  id: string;
  name: string;
  subjectId: string;
  weight: number;
  description?: string;
  createdAt: string;
}

export interface Topic {
  id: string;
  name: string;
  chapterId: string;
  weight: number;
  createdAt: string;
}

export interface Subtopic {
  id: string;
  name: string;
  topicId: string;
  weight: number;
  createdAt: string;
}

export type AssessmentType = 'CW' | 'HW' | 'Exam';

export interface Assessment {
  id: string;
  subtopicId: string;
  type: AssessmentType;
  date: string;
  maxMarks: number;
  description?: string;
  createdAt: string;
}

export interface Mark {
  id: string;
  studentId: string;
  assessmentId: string;
  marksObtained: number;
  maxMarks: number;
  updatedAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface Attendance {
  id: string;
  studentId: string;
  subjectId: string;
  date: string;
  status: AttendanceStatus;
}

export interface PerformanceNode {
  id: string;
  name: string;
  score: number; // 0-100
  weight: number;
  children?: PerformanceNode[];
}
