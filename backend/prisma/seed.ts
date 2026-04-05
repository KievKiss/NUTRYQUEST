import { PrismaClient, AchievementCode } from '@prisma/client';

const prisma = new PrismaClient();

const achievements = [
  {
    code: AchievementCode.FIRST_MEAL,
    name: 'Primeira Refeicao',
    description: 'Registre sua primeira refeicao.',
    icon: 'plate',
    points: 50,
    criteria: { mealLogs: 1 },
  },
  {
    code: AchievementCode.WEEK_STREAK,
    name: 'Uma Semana Forte',
    description: 'Mantenha um streak de 7 dias.',
    icon: 'flame',
    points: 150,
    criteria: { streak: 7 },
  },
  {
    code: AchievementCode.PERFECT_DAY,
    name: 'Dia Perfeito',
    description: 'Alcance score diario de 95 ou mais.',
    icon: 'star',
    points: 200,
    criteria: { dailyScore: 95 },
  },
  {
    code: AchievementCode.MONTH_WARRIOR,
    name: 'Guerreiro do Mes',
    description: 'Mantenha um streak de 30 dias.',
    icon: 'trophy',
    points: 500,
    criteria: { streak: 30 },
  },
  {
    code: AchievementCode.PROTEIN_MASTER,
    name: 'Mestre das Proteinas',
    description: 'Bata a meta de proteina por 7 dias consecutivos.',
    icon: 'protein',
    points: 250,
    criteria: { proteinTargetDays: 7 },
  },
  {
    code: AchievementCode.EARLY_BIRD,
    name: 'Madrugador',
    description: 'Registre o cafe da manha antes das 08:00 em 5 dias.',
    icon: 'sunrise',
    points: 120,
    criteria: { breakfastBefore: '08:00', days: 5 },
  },
  {
    code: AchievementCode.SOCIAL_BUTTERFLY,
    name: 'Borboleta Social',
    description: 'Tenha 5 amizades aceitas.',
    icon: 'users',
    points: 100,
    criteria: { friends: 5 },
  },
  {
    code: AchievementCode.TOP_10,
    name: 'Top 10',
    description: 'Entre no top 10 do ranking global.',
    icon: 'medal',
    points: 300,
    criteria: { globalRank: 10 },
  },
];

async function main() {
  for (const achievement of achievements) {
    await prisma.achievementDefinition.upsert({
      where: { code: achievement.code },
      update: achievement,
      create: achievement,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
