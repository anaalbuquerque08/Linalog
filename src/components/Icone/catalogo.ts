import {
  Apple, Bike, BookOpen, Briefcase, Calendar, CalendarDays, ChartColumn, Coffee, Dumbbell, Film,
  Flower2, Gamepad2, Heart, HeartPulse, House, Leaf, ListChecks, Moon, Music, NotebookPen,
  Palette, PiggyBank, Repeat, Sparkles, Star, Sun, Target, Trophy, Tv, Wallet,
} from 'lucide-react';

/** Ícones disponíveis para o usuário escolher. Importados um a um para o bundle ficar leve. */
export const ICONES = {
  casa: House, sol: Sun, lua: Moon, calendario: Calendar, agenda: CalendarDays, trabalho: Briefcase,
  carteira: Wallet, cofrinho: PiggyBank, repetir: Repeat, lista: ListChecks, coracao: Heart,
  saude: HeartPulse, maca: Apple, haltere: Dumbbell, bicicleta: Bike, folha: Leaf, flor: Flower2,
  filme: Film, tv: Tv, livro: BookOpen, jogo: Gamepad2, musica: Music, alvo: Target, trofeu: Trophy,
  estrela: Star, brilho: Sparkles, diario: NotebookPen, grafico: ChartColumn, cafe: Coffee,
  paleta: Palette,
};

export type NomeIcone = keyof typeof ICONES;
