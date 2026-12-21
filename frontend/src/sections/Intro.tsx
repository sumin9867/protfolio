import { Bio } from './Bio'
import { Hero } from './Hero'

/** The v2 hero followed by the existing portfolio bio section. */
export function Intro() {
  return (
    <div>
      <Hero />
      <Bio />
    </div>
  )
}
