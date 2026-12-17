import { useState } from 'react'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { Intro } from './sections/Intro'
import { ValueProp } from './sections/ValueProp'
import { Services } from './sections/Services'
import { Work } from './sections/Work'
import { Experience } from './sections/Experience'
import { Testimonials } from './sections/Testimonials'
import { Contact } from './sections/Contact'
import { SwarmRebuild } from './components/swarm/SwarmRebuild'
import { SwarmToggle, readSwarmEnabled, saveSwarmEnabled } from './components/SwarmToggle'

export default function App() {
  // Visitors can switch the build animation off; the choice is remembered.
  const [swarmOn, setSwarmOn] = useState(readSwarmEnabled)
  const toggleSwarm = (on: boolean) => {
    saveSwarmEnabled(on)
    setSwarmOn(on)
  }

  return (
    <>
      <Navbar />
      <main>
        <Intro />
        <ValueProp />
        <Services />
        <Work />
        <Experience />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
      {/* Unmounting stops the run and reveals the whole page; mounting rebuilds it. */}
      {swarmOn && (
        <SwarmRebuild cursorCount={40} speed={1.6} buildOnScroll sound autoRun showTrigger={false} showHud={false} />
      )}
      <SwarmToggle on={swarmOn} onChange={toggleSwarm} />
    </>
  )
}
