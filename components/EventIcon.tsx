import { Briefcase, Cake, Flame, Gem, Heart, HeartHandshake, Moon, Star, type LucideProps } from "lucide-react";

const MAP = { dugun: Heart, nisan: Gem, soz: HeartHandshake, kina: Flame, sunnet: Star, dogum: Cake, mevlit: Moon, kurum: Briefcase };

export default function EventIcon({ type, ...p }: { type: string } & LucideProps) {
  const Ic = MAP[type as keyof typeof MAP] ?? Heart;
  return <Ic {...p} />;
}
