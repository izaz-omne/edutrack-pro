import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { AssessmentType } from '../types';
import { seedGlobalCurriculum } from './sscCurriculum';

const FIRST_NAMES = ['Alice', 'Bob', 'Charlie', 'Diana', 'Ethan', 'Fiona', 'George', 'Hannah', 'Ian', 'Julia', 'Kevin', 'Laura', 'Mike', 'Nina', 'Oscar', 'Paula', 'Quinn', 'Rose', 'Sam', 'Tina', 'Umar', 'Vera', 'Will', 'Xena', 'Yusuf', 'Zoe'];
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez'];

function getRandomName() {
  return `${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]}`;
}

export async function seedDemoData(userId: string) {
  try {
    // Ensure global curriculum exists and get its ID
    const globalSubjectId = await seedGlobalCurriculum();
    if (typeof globalSubjectId !== 'string') return false;

    const batchConfigs = [
      { name: 'Class 10 - Alpha', year: '2025-26', desc: 'Advanced Science & Math', studentCount: 15 },
      { name: 'Class 12 - Beta', year: '2025-26', desc: 'Pre-Engineering Focus', studentCount: 12 },
      { name: 'Class 9 - Gamma', year: '2025-26', desc: 'Foundation Batch', studentCount: 10 }
    ];

    const studentIds: string[] = [];
    for (const config of batchConfigs) {
      // 1. Create Batch linked to global subject
      const batchRef = await addDoc(collection(db, 'batches'), {
        name: config.name,
        academicYear: config.year,
        description: config.desc,
        teacherId: userId,
        subjectId: globalSubjectId,
        createdAt: new Date().toISOString()
      });
      const batchId = batchRef.id;
      studentIds.push(...await createStudents(batchId, config.studentCount, config.name));
    }
    return true;
  } catch (error) {
    console.error('Error seeding demo data:', error);
    throw error;
  }
}

async function createStudents(batchId: string, count: number, batchName: string) {
  const studentIds: string[] = [];
  for (let i = 0; i < count; i++) {
    const sRef = await addDoc(collection(db, 'students'), {
      name: getRandomName(),
      rollNumber: `${batchName.split(' ').pop()}-${(i + 1).toString().padStart(3, '0')}`,
      batchId: batchId,
      createdAt: new Date().toISOString()
    });
    studentIds.push(sRef.id);
  }
  return studentIds;
}
