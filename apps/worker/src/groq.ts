import type { Question } from '@fumik/shared/types';

export const FALLBACK_QUESTIONS: Question[] = [
  {
    id: 'fb_1',
    category: 'GEOGRAPHY',
    question: 'Which country has the most natural lakes?',
    options: ['Canada', 'Russia', 'United States', 'Brazil'],
    correctIndex: 0,
    difficulty: 'medium',
  },
  {
    id: 'fb_2',
    category: 'SCIENCE',
    question: 'What is the only metal that is liquid at room temperature?',
    options: ['Mercury', 'Gallium', 'Bromine', 'Cesium'],
    correctIndex: 0,
    difficulty: 'easy',
  },
  {
    id: 'fb_3',
    category: 'HISTORY',
    question: 'Who was the first Emperor of Rome?',
    options: ['Julius Caesar', 'Augustus', 'Nero', 'Marcus Aurelius'],
    correctIndex: 1,
    difficulty: 'medium',
  },
  {
    id: 'fb_4',
    category: 'TECHNOLOGY',
    question: "What does 'HTTP' stand for in web addresses?",
    options: [
      'HyperText Transfer Protocol',
      'HighText Transfer Path',
      'HyperTech Transmission Protocol',
      'HyperText Terminal Program',
    ],
    correctIndex: 0,
    difficulty: 'easy',
  },
  {
    id: 'fb_5',
    category: 'POP CULTURE',
    question: 'Which movie won the first-ever Academy Award for Best Picture?',
    options: ['Wings', 'Metropolis', 'The Jazz Singer', 'Sunrise'],
    correctIndex: 0,
    difficulty: 'hard',
  },
  {
    id: 'fb_6',
    category: 'SCIENCE',
    question: "Which gas makes up about 78% of Earth's atmosphere?",
    options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Argon'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_7',
    category: 'GEOGRAPHY',
    question: 'What is the capital city of Australia?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Brisbane'],
    correctIndex: 2,
    difficulty: 'easy',
  },
  {
    id: 'fb_8',
    category: 'LITERATURE',
    question: "Who wrote the classic novel '1984'?",
    options: ['Aldous Huxley', 'George Orwell', 'Ray Bradbury', 'H.G. Wells'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_9',
    category: 'SPORTS',
    question: 'How many players are on the field for one team in a standard soccer match?',
    options: ['10', '11', '12', '9'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_10',
    category: 'ART',
    question: "Which artist painted the 'Mona Lisa'?",
    options: ['Vincent van Gogh', 'Leonardo da Vinci', 'Pablo Picasso', 'Michelangelo'],
    correctIndex: 1,
    difficulty: 'easy',
  },
];

export async function generateTriviaQuestions(
  apiKey: string | undefined,
  categories: string[],
  count = 8,
  difficulties: string[] = ['medium']
): Promise<Question[]> {
  if (!apiKey) {
    return [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, count);
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: `You are Fumik trivia engine. Generate ${count} crisp, fun trivia questions across categories: ${categories.join(', ')}. Difficulties: ${difficulties.join(', ')}. Seed: ${Date.now()}_${Math.random()}. Return ONLY valid JSON object {"questions":[{"id":"q1","category":"...","question":"...","options":["A","B","C","D"],"correctIndex":0,"difficulty":"easy|medium|hard"}]} with exactly 4 options per question.`,
          },
          { role: 'user', content: `Generate ${count} questions now.` },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.9,
      }),
    });

    if (!response.ok) {
      return [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, count);
    }

    const data: any = await response.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    const list = Array.isArray(parsed.questions) ? parsed.questions : [];
    const valid = list.filter(
      (q: any) =>
        q &&
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.correctIndex === 'number'
    );

    return valid.length >= 3
      ? valid.slice(0, count)
      : [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, count);
  } catch {
    return [...FALLBACK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, count);
  }
}
