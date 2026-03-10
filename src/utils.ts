import { Mark, Assessment, Subtopic, Topic, Chapter, Subject } from './types';

export const calculatePerformance = (
  marks: Mark[],
  assessments: Assessment[],
  subtopics: Subtopic[],
  topics: Topic[],
  chapters: Chapter[],
  subjects: Subject[]
) => {
  // Map assessments to subtopics
  const subtopicScores: Record<string, number[]> = {};
  marks.forEach(mark => {
    const assessment = assessments.find(a => a.id === mark.assessmentId);
    if (assessment) {
      const score = (mark.marksObtained / mark.maxMarks) * 100;
      if (!subtopicScores[assessment.subtopicId]) subtopicScores[assessment.subtopicId] = [];
      subtopicScores[assessment.subtopicId].push(score);
    }
  });

  const getAverage = (scores: number[]) => scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  // Hierarchical aggregation
  const subtopicResults = subtopics.map(st => ({
    ...st,
    score: getAverage(subtopicScores[st.id] || [])
  }));

  const topicResults = topics.map(t => {
    const children = subtopicResults.filter(st => st.topicId === t.id);
    const totalWeight = children.reduce((sum, c) => sum + (c.weight || 1), 0);
    const score = totalWeight ? children.reduce((sum, c) => sum + (c.score * (c.weight || 1)), 0) / totalWeight : 0;
    return { ...t, score };
  });

  const chapterResults = chapters.map(c => {
    const children = topicResults.filter(t => t.chapterId === c.id);
    const totalWeight = children.reduce((sum, t) => sum + (t.weight || 1), 0);
    const score = totalWeight ? children.reduce((sum, t) => sum + (t.score * (t.weight || 1)), 0) / totalWeight : 0;
    return { ...c, score };
  });

  const subjectResults = subjects.map(s => {
    const children = chapterResults.filter(c => c.subjectId === s.id);
    const totalWeight = children.reduce((sum, c) => sum + (c.weight || 1), 0);
    const score = totalWeight ? children.reduce((sum, c) => sum + (c.score * (c.weight || 1)), 0) / totalWeight : 0;
    return { ...s, score };
  });

  return {
    subtopicResults,
    topicResults,
    chapterResults,
    subjectResults,
    overall: getAverage(subjectResults.map(s => s.score))
  };
};
