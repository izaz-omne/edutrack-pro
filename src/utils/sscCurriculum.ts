import { db } from '../firebase';
import { collection, addDoc, getDocs, query, where, updateDoc, doc, deleteDoc } from 'firebase/firestore';

export const SSC_MATH_CURRICULUM_TYPE = 'SSC_MATH';
const SSC_MATH_SUBJECT_NAME = 'General SSC Math';

export async function seedGlobalCurriculum() {
  try {
    // 1. Cleanup: Remove all non-global subjects as requested
    const allSubjectsSnap = await getDocs(collection(db, 'subjects'));
    for (const sDoc of allSubjectsSnap.docs) {
      const data = sDoc.data();
      if (!data.isGlobal) {
        await deleteDoc(doc(db, 'subjects', sDoc.id));
      }
    }

    // 2. Check if the global subject already exists
    const q = query(collection(db, 'subjects'), where('curriculumType', '==', SSC_MATH_CURRICULUM_TYPE), where('isGlobal', '==', true));
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      const existingDoc = snap.docs[0];
      const data = existingDoc.data();
      if (data.name !== SSC_MATH_SUBJECT_NAME) {
        await updateDoc(doc(db, 'subjects', existingDoc.id), { name: SSC_MATH_SUBJECT_NAME });
      }
      return existingDoc.id;
    }

    // 1. Create Global Subject
    const subjectRef = await addDoc(collection(db, 'subjects'), {
      name: SSC_MATH_SUBJECT_NAME,
      isGlobal: true,
      weight: 1,
      curriculumType: SSC_MATH_CURRICULUM_TYPE,
      createdAt: new Date().toISOString()
    });
    const subjectId = subjectRef.id;

    const curriculum = [
      {
        chapter: "1. Real Numbers",
        skills: "number sense, classification, simplification, logical reasoning",
        topics: [{ name: "Real Numbers", subtopics: ["Classification", "Simplification"] }]
      },
      {
        chapter: "2. Set and Function",
        skills: "logical thinking, abstraction, symbolic representation",
        topics: [
          { name: "2.1 Sets", subtopics: ["Set Operations", "Venn Diagrams"] },
          { name: "2.2 Functions", subtopics: ["Domain and Range", "Function Types"] }
        ]
      },
      {
        chapter: "3. Algebraic Expressions",
        skills: "algebraic manipulation, pattern recognition, symbolic reasoning, problem translation",
        topics: [
          { name: "3.1 Square Formula", subtopics: ["Expansion", "Simplification"] },
          { name: "3.2 Cube Formula", subtopics: ["Expansion", "Simplification"] },
          { name: "3.3 Factorization", subtopics: ["Middle Term", "Grouping"] },
          { name: "3.4 Factorization using Factor Theorem", subtopics: ["Remainder Theorem", "Factorization"] },
          { name: "3.5 Real Life Problems", subtopics: ["Word Problems"] }
        ]
      },
      {
        chapter: "4. Exponent and Logarithm",
        skills: "exponential reasoning, rule application, numerical simplification",
        topics: [
          { name: "4.1 Exponential", subtopics: ["Laws of Exponents"] },
          { name: "4.2 Logarithm", subtopics: ["Laws of Logarithms"] },
          { name: "4.3 Mantissa and Characteristic", subtopics: ["Common Logarithms"] }
        ]
      },
      {
        chapter: "5. Equations",
        skills: "equation modeling, algebraic solving, mathematical translation",
        topics: [
          { name: "5.1 First Degree Equation", subtopics: ["Linear Equations"] },
          { name: "5.2 Second Degree Equation", subtopics: ["Quadratic Equations"] }
        ]
      },
      {
        chapter: "6. Geometry Basics",
        skills: "deductive reasoning, logical proof, geometric intuition",
        topics: [
          { name: "Axioms", subtopics: ["Euclidean Axioms"] },
          { name: "Basic Theorems", subtopics: ["Lines and Angles"] }
        ]
      },
      {
        chapter: "7. Practical Geometry",
        skills: "spatial reasoning, construction accuracy, geometric visualization",
        topics: [
          { name: "7.1 Triangle Construction", subtopics: ["SSS", "SAS", "ASA"] },
          { name: "7.2 Quadrilateral Construction", subtopics: ["Parallelogram", "Rhombus"] }
        ]
      },
      {
        chapter: "8. Circle Theorems",
        skills: "theorem application, congruence reasoning, geometric proof",
        topics: [
          { name: "8.1 Chord–Center Theorems", subtopics: ["Perpendicular from Center"] },
          { name: "8.2 Central–Circumference Angle Relation", subtopics: ["Angle at Center"] },
          { name: "8.3 Cyclic Quadrilateral", subtopics: ["Opposite Angles Sum"] },
          { name: "8.4 Tangent–Circle Theorems", subtopics: ["Tangent Perpendicular to Radius"] },
          { name: "8.5 Circle Constructions", subtopics: ["Incircle", "Circumcircle"] }
        ]
      },
      {
        chapter: "9. Trigonometry",
        skills: "ratio reasoning, angle analysis, geometric interpretation",
        topics: [
          { name: "Trigonometric Ratios (<90°)", subtopics: ["sin, cos, tan", "Values of Ratios"] }
        ]
      },
      {
        chapter: "10. Height and Distance",
        skills: "real-world modeling, trigonometric application, spatial problem solving",
        topics: [
          { name: "Incline and Decline Problems", subtopics: ["Angle of Elevation", "Angle of Depression"] }
        ]
      },
      {
        chapter: "11. Ratio and Proportion",
        skills: "proportional reasoning, relational thinking",
        topics: [
          { name: "11.1 Ratio Problems", subtopics: ["Comparison of Ratios"] },
          { name: "11.2 Continued Proportion", subtopics: ["Mean Proportional"] }
        ]
      },
      {
        chapter: "12. Simultaneous Equations",
        skills: "system solving, algebraic strategy selection, graphical interpretation",
        topics: [
          { name: "12.1 Simultaneous Equations", subtopics: ["Linear Systems"] },
          { name: "12.2 Solution Methods", subtopics: ["Substitution", "Elimination", "Cross-multiplication"] },
          { name: "12.3 Real Life Problems", subtopics: ["Word Problems"] },
          { name: "12.4 Graphical Solution", subtopics: ["Plotting Lines"] }
        ]
      },
      {
        chapter: "13. Series",
        skills: "sequence recognition, pattern analysis, summation reasoning",
        topics: [
          { name: "13.1 Arithmetic Series", subtopics: ["Common Difference", "Sum of n terms"] },
          { name: "13.2 Geometric Series", subtopics: ["Common Ratio", "Sum of n terms"] }
        ]
      },
      {
        chapter: "14. Similarity and Symmetry",
        skills: "proportional geometry, structural analysis, symmetry recognition",
        topics: [
          { name: "14.1 Triangle Ratio Geometry", subtopics: ["Thales Theorem"] },
          { name: "14.2 Triangle Similarity Theorems", subtopics: ["AAA", "SAS", "SSS Similarity"] },
          { name: "14.3 Geometric Symmetry", subtopics: ["Line Symmetry", "Rotational Symmetry"] }
        ]
      },
      {
        chapter: "15. Area Theorems",
        skills: "proof construction, area reasoning, geometric deduction",
        topics: [
          { name: "15.1 Area Based Theorems", subtopics: ["Parallelograms on same base"] }
        ]
      },
      {
        chapter: "16. Mensuration",
        skills: "spatial measurement, formula application, dimensional reasoning",
        topics: [
          { name: "16.1 Triangle", subtopics: ["Heron's Formula"] },
          { name: "16.2 Quadrilateral", subtopics: ["Area of Trapezium"] },
          { name: "16.3 Circle", subtopics: ["Circumference", "Area of Sector"] },
          { name: "16.4 3D Shapes", subtopics: ["Cylinder", "Sphere", "Cone"] }
        ]
      },
      {
        chapter: "17. Statistics",
        skills: "data interpretation, numerical analysis, graphical reasoning",
        topics: [
          { name: "Statistics", subtopics: ["Data Representation", "Central Tendency"] }
        ]
      }
    ];

    for (let i = 0; i < curriculum.length; i++) {
      const item = curriculum[i];
      const chapterRef = await addDoc(collection(db, 'chapters'), {
        name: item.chapter,
        subjectId: subjectId,
        description: item.skills,
        weight: i + 1,
        createdAt: new Date().toISOString()
      });
      const chapterId = chapterRef.id;

      for (let j = 0; j < item.topics.length; j++) {
        const topic = item.topics[j];
        const topicRef = await addDoc(collection(db, 'topics'), {
          name: topic.name,
          chapterId: chapterId,
          weight: j + 1,
          createdAt: new Date().toISOString()
        });
        const topicId = topicRef.id;

        for (let k = 0; k < topic.subtopics.length; k++) {
          const subName = topic.subtopics[k];
          await addDoc(collection(db, 'subtopics'), {
            name: subName,
            topicId: topicId,
            weight: k + 1,
            createdAt: new Date().toISOString()
          });
        }
      }
    }

    return subjectId;
  } catch (error) {
    console.error('Error seeding SSC curriculum:', error);
    throw error;
  }
}
