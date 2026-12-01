import { Vector3 } from 'three'
import { MAX_HITS } from './shieldMaterial'

export const SHIELD_STATE = {
  REVEALING: 'revealing',
  ACTIVE: 'active',
  COLLAPSING: 'collapsing',
  OFFLINE: 'offline'
}

const ACCEPTS_HITS = [SHIELD_STATE.REVEALING, SHIELD_STATE.ACTIVE]

const getNextAutoImpactDelay = (interval) => interval * (0.4 + Math.random() * 1.2)

// Hits go into a ring buffer of MAX_HITS slots; the oldest ripple is overwritten first.
export const createShieldState = (uniforms, params) => {
  const shield = { state: SHIELD_STATE.REVEALING, life: 1, reveal: 0, time: 0 }
  let nextSlot = 0
  let offlineTimer = 0
  let autoImpactTimer = getNextAutoImpactDelay(params.autoInterval)

  const takeDamage = () => {
    shield.life = Math.max(shield.life - params.damage, 0)
    if (shield.life === 0) shield.state = SHIELD_STATE.COLLAPSING
  }

  const registerHit = (localPoint) => {
    if (!ACCEPTS_HITS.includes(shield.state)) return
    const slot = nextSlot % MAX_HITS
    uniforms.uHitPos.value[slot].copy(localPoint)
    uniforms.uHitTime.value[slot] = shield.time
    nextSlot += 1
    takeDamage()
  }

  const spawnRandomHit = () => registerHit(new Vector3().randomDirection())

  const updateAutoImpacts = (delta) => {
    if (!params.autoImpacts) return
    autoImpactTimer -= delta
    if (autoImpactTimer > 0) return
    autoImpactTimer = getNextAutoImpactDelay(params.autoInterval)
    spawnRandomHit()
  }

  const STATE_UPDATES = {
    [SHIELD_STATE.REVEALING]: (delta) => {
      shield.reveal = Math.min(shield.reveal + delta / params.revealDuration, 1)
      if (shield.reveal === 1) shield.state = SHIELD_STATE.ACTIVE
    },
    [SHIELD_STATE.ACTIVE]: (delta) => {
      shield.life = Math.min(shield.life + params.regenRate * delta, 1)
    },
    [SHIELD_STATE.COLLAPSING]: (delta) => {
      shield.reveal = Math.max(shield.reveal - delta / params.collapseDuration, 0)
      if (shield.reveal > 0) return
      shield.state = SHIELD_STATE.OFFLINE
      offlineTimer = params.rechargeDelay
    },
    [SHIELD_STATE.OFFLINE]: (delta) => {
      offlineTimer -= delta
      if (offlineTimer > 0) return
      shield.life = 1
      shield.state = SHIELD_STATE.REVEALING
    }
  }

  const update = (delta, elapsed) => {
    shield.time = elapsed
    STATE_UPDATES[shield.state](delta)
    updateAutoImpacts(delta)
    uniforms.uTime.value = elapsed
    uniforms.uLife.value = shield.life
    uniforms.uReveal.value = shield.reveal
  }

  const replayReveal = () => {
    shield.reveal = 0
    shield.state = SHIELD_STATE.REVEALING
  }

  const restoreShield = () => {
    shield.life = 1
    if (shield.state !== SHIELD_STATE.ACTIVE) replayReveal()
  }

  return { shield, registerHit, spawnRandomHit, update, replayReveal, restoreShield }
}
