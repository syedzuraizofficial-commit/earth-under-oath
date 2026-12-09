// A SIMPLIFIED MODEL of the solar wind meeting Earth's magnetic field, for the Core Vault memory.
//
// It is a teaching picture, not a measurement: it shows the idea (the field turns most of the wind aside, but not all of it,
// and with no field far more of it reaches the air). It never claims a number about the real Earth.
//
// Particles fly in from the Sun side (+x) towards a planet at `centre`. With the field on, most are turned aside by the field
// shell and slide round it. A small fixed share (every 10th particle) is not turned aside, so the field is NOT a perfect shield.
// With the field off, nothing is turned aside. A particle that reaches the atmosphere is counted as "eroded".

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WindParticle extends Vec3 {
  vx: number;
  vy: number;
  vz: number;
  /** True for the particles the field does not turn aside. */
  leaky: boolean;
}

export interface WindGeometry {
  centre: Vec3;
  shellRadius: number; // the field shell the wind is turned aside by
  atmosphereRadius: number;
  /** Particles start at this x (the Sun side) and are recycled when they pass this x on the far side. */
  startX: number;
  endX: number;
  /** Particles start inside a disc of this radius around the flight path. */
  beamRadius: number;
  speed: number;
}

export const DEFAULT_GEOMETRY: WindGeometry = {
  centre: { x: 0, y: 2.6, z: 0 },
  shellRadius: 4.2,
  atmosphereRadius: 2.6,
  startX: 13,
  endX: -13,
  beamRadius: 3.5,
  speed: 5,
};

export class WindSim {
  readonly particles: WindParticle[];
  spawned = 0;
  eroded = 0;
  private seed: number;

  constructor(
    count: number,
    seed = 2026,
    private readonly geometry: WindGeometry = DEFAULT_GEOMETRY,
  ) {
    this.seed = seed;
    this.particles = Array.from({ length: count }, (_, i) => this.spawn(i, i / count));
    this.spawned = 0; // the first batch is just the starting picture
  }

  /** Fraction of particles (since the start) that reached the atmosphere. */
  erosionFraction(): number {
    return this.spawned === 0 ? 0 : this.eroded / this.spawned;
  }

  /** Move every particle by dt seconds. Returns how many reached the atmosphere in this step. */
  step(dt: number, fieldOn: boolean): number {
    const g = this.geometry;
    let erodedNow = 0;
    this.particles.forEach((p, i) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const dx = p.x - g.centre.x;
      const dy = p.y - g.centre.y;
      const dz = p.z - g.centre.z;
      const distance = Math.hypot(dx, dy, dz);

      if (distance < g.atmosphereRadius && (!fieldOn || p.leaky)) {
        // reached the air: counted, then a new particle starts again on the Sun side
        this.eroded += 1;
        erodedNow += 1;
        this.replace(i);
        return;
      }

      if (fieldOn && !p.leaky && distance < g.shellRadius) {
        // turned aside: pushed out to the shell, then it slides round it (keeping only the sideways part of its motion)
        const nx = dx / distance;
        const ny = dy / distance;
        const nz = dz / distance;
        p.x = g.centre.x + nx * g.shellRadius;
        p.y = g.centre.y + ny * g.shellRadius;
        p.z = g.centre.z + nz * g.shellRadius;
        const inward = p.vx * nx + p.vy * ny + p.vz * nz;
        if (inward < 0) {
          p.vx -= inward * nx;
          p.vy -= inward * ny;
          p.vz -= inward * nz;
          const length = Math.hypot(p.vx, p.vy, p.vz) || 1;
          p.vx = (p.vx / length) * g.speed;
          p.vy = (p.vy / length) * g.speed;
          p.vz = (p.vz / length) * g.speed;
        }
      }

      if (p.x < g.endX) this.replace(i);
    });
    return erodedNow;
  }

  private random(): number {
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }

  private spawn(index: number, phase: number): WindParticle {
    const g = this.geometry;
    const angle = this.random() * Math.PI * 2;
    const radius = Math.sqrt(this.random()) * g.beamRadius;
    return {
      x: g.startX + (g.endX - g.startX) * phase * 0.9, // the first batch is spread along the whole flight path
      y: g.centre.y + Math.cos(angle) * radius,
      z: g.centre.z + Math.sin(angle) * radius,
      vx: -g.speed,
      vy: 0,
      vz: 0,
      leaky: index % 10 === 0,
    };
  }

  private replace(index: number): void {
    const fresh = this.spawn(index, 0);
    this.particles[index] = fresh;
    this.spawned += 1;
  }
}
