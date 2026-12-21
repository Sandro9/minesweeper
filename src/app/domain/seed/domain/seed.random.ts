export class SeedRandom {
  private seed: number;
  public readonly seedString: string;

  constructor(seedString: string) {
    this.seedString = seedString;
    this.seed = SeedRandom.stringToSeed(seedString);
  }

  public getSeed(): number {
    return this.seed;
  }

  // FNV-1a 32-bit hash so permutations like "ab" and "ba" produce distinct seeds
  private static stringToSeed(seedString: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < seedString.length; i++) {
      hash ^= seedString.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  private lcg(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  public random(): number {
    return this.lcg();
  }

  public nextInt(maxExclusive: number): number {
    return Math.floor(this.random() * maxExclusive);
  }

  public randomInRange(min: number, max: number): number {
    return min + this.random() * (max - min);
  }
}
