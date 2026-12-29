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
  {
    id: 'fb_11',
    category: 'SCIENCE',
    question: 'What is the hardest naturally occurring substance on Earth?',
    options: ['Quartz', 'Diamond', 'Titanium', 'Obsidian'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_12',
    category: 'GEOGRAPHY',
    question: 'Which river flows through the city of Cairo?',
    options: ['Tigris', 'Nile', 'Danube', 'Amazon'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_13',
    category: 'TECHNOLOGY',
    question: 'Who is known as the first computer programmer?',
    options: ['Grace Hopper', 'Ada Lovelace', 'Alan Turing', 'Margaret Hamilton'],
    correctIndex: 1,
    difficulty: 'medium',
  },
  {
    id: 'fb_14',
    category: 'SPORTS',
    question: 'In which sport would you perform a slam dunk?',
    options: ['Volleyball', 'Basketball', 'Tennis', 'Handball'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_15',
    category: 'HISTORY',
    question: 'In which year did the Berlin Wall fall?',
    options: ['1985', '1987', '1989', '1991'],
    correctIndex: 2,
    difficulty: 'medium',
  },
  {
    id: 'fb_16',
    category: 'POP CULTURE',
    question: 'Which planet is Luke Skywalker’s homeworld of Tatooine famous for?',
    options: ['Blue rings', 'Two suns', 'Purple oceans', 'No gravity'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_17',
    category: 'SCIENCE',
    question: 'How many bones are in the adult human body?',
    options: ['196', '206', '216', '226'],
    correctIndex: 1,
    difficulty: 'medium',
  },
  {
    id: 'fb_18',
    category: 'GEOGRAPHY',
    question: 'Which country is both in Europe and Asia?',
    options: ['Spain', 'Turkey', 'Poland', 'Egypt'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_19',
    category: 'TECHNOLOGY',
    question: 'What does GPU stand for?',
    options: ['General Processing Unit', 'Graphics Processing Unit', 'Global Power Unit', 'Grid Protocol Unit'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_20',
    category: 'LITERATURE',
    question: 'Who wrote the Harry Potter series?',
    options: ['Suzanne Collins', 'J.K. Rowling', 'Rick Riordan', 'C.S. Lewis'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_21',
    category: 'HISTORY',
    question: 'Which ancient wonder was located in Alexandria?',
    options: ['Colossus', 'Lighthouse', 'Hanging Gardens', 'Mausoleum'],
    correctIndex: 1,
    difficulty: 'medium',
  },
  {
    id: 'fb_22',
    category: 'SCIENCE',
    question: 'What is the chemical symbol for Gold?',
    options: ['Gd', 'Au', 'Ag', 'Go'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_23',
    category: 'GEOGRAPHY',
    question: 'Which is the smallest country in the world by area?',
    options: ['Monaco', 'Vatican City', 'San Marino', 'Malta'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_24',
    category: 'SPORTS',
    question: 'How many minutes is a standard regulation football (soccer) match?',
    options: ['80', '90', '100', '120'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_25',
    category: 'ART',
    question: 'Who painted “The Starry Night”?',
    options: ['Claude Monet', 'Vincent van Gogh', 'Edvard Munch', 'Salvador Dalí'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_26',
    category: 'TECHNOLOGY',
    question: 'Which programming language is primarily used to style web pages?',
    options: ['HTML', 'CSS', 'SQL', 'Rust'],
    correctIndex: 1,
    difficulty: 'easy',
  },
  {
    id: 'fb_27',
    category: 'SCIENCE',
    question: 'Which planet has the most moons in our solar system?',
    options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'],
    correctIndex: 1,
    difficulty: 'medium',
  },
  {
    id: 'fb_28',
    category: 'GEOGRAPHY',
    question: 'What is the longest mountain range above sea level?',
    options: ['Himalayas', 'Andes', 'Rockies', 'Alps'],
    correctIndex: 1,
    difficulty: 'medium',
  },
  {
    id: 'fb_29',
    category: 'POP CULTURE',
    question: 'In chess, how many total squares are on the board?',
    options: ['48', '56', '64', '72'],
    correctIndex: 2,
    difficulty: 'easy',
  },
  {
    id: 'fb_30',
    category: 'HISTORY',
    question: 'Which empire built Machu Picchu?',
    options: ['Maya', 'Aztec', 'Inca', 'Olmec'],
    correctIndex: 2,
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
