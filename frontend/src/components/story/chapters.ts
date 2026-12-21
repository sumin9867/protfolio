/** The page's story, in order. `anchor` is the element id the side rail scrolls to. */
export type Chapter = { number: string; label: string; anchor: string; title?: string; line?: string }

export const chapters: Chapter[] = [
  { number: '01', label: 'The builder', anchor: 'hero' },
  { number: '02', label: 'Who I am', anchor: 'bio' },
  { number: '03', label: 'What I do', anchor: 'chapter-03', title: 'What I do', line: 'The skills I bring to every build.' },
  { number: '04', label: 'Shipped', anchor: 'chapter-04', title: "What I've shipped", line: 'Apps people actually download and use.' },
  { number: '05', label: 'The journey', anchor: 'chapter-05', title: 'The journey', line: "Where I've learned, built and grown." },
  { number: '06', label: 'Voices', anchor: 'chapter-06', title: 'What people say', line: "Words from the people I've built with." },
  { number: '07', label: 'Your chapter', anchor: 'chapter-07', title: 'Your chapter', line: "Let's write the next part together." },
]

export const chapterByNumber = (number: string) => chapters.find((c) => c.number === number)!
