import { Footer } from './components/Footer'
import { Intro } from './sections/Intro'
import { Services } from './sections/Services'
import { Work } from './sections/Work'
import { Experience } from './sections/Experience'
import { Testimonials } from './sections/Testimonials'
import { Contact } from './sections/Contact'
import { ChapterCard, StoryExtras, ValueProp } from './components/story/LazyStory'
import { useSmoothScroll } from './components/story/useSmoothScroll'

export default function App() {
  useSmoothScroll()

  return (
    <>
      <main>
        <Intro />
        <ValueProp />
        <ChapterCard number="03" />
        <Services />
        <ChapterCard number="04" />
        <Work />
        <ChapterCard number="05" />
        <Experience />
        <ChapterCard number="06" />
        <Testimonials />
        <ChapterCard number="07" />
        <Contact />
      </main>
      <Footer />
      <StoryExtras />
    </>
  )
}
