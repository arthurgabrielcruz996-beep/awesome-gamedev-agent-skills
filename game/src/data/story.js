// Modo História — "A Ascensão". Seis capítulos com objetivos e diálogos.

export const STORY = {
  title: 'A Ascensão',
  subtitle: 'Da peneira ao topo do mundo.',
  club: 'porto-azul',
  chapters: [
    {
      id: 1,
      title: 'O Peneira',
      subtitle: 'Tudo começa com uma chance',
      opponent: 'alvinegro-sp',
      difficulty: 'amador',
      halfSeconds: 100,
      reward: { xp: 120, coins: 300 },
      objectives: [{ type: 'goals', count: 1, label: 'Marque pelo menos 1 gol' }],
      story: [
        { who: 'Narrador', text: 'Porto Alegre, 6h da manhã. Você chega ao Centro de Treinamento do Porto Azul com uma chuteira emprestada e uma pasta de exames na mão.' },
        { who: 'Válter Braga', text: 'São duzentos garotos para três vagas. Mostre em vinte minutos o que eu levaria uma temporada para ensinar.' },
        { who: 'Você', text: 'É só futebol. É só fazer o que eu faço na rua desde os seis anos.' },
      ],
    },
    {
      id: 2,
      title: 'A Estreia',
      subtitle: 'O primeiro jogo como profissional',
      opponent: 'tricolor-paulista',
      difficulty: 'profissional',
      halfSeconds: 120,
      reward: { xp: 180, coins: 500 },
      objectives: [{ type: 'win', label: 'Vença a partida' }],
      story: [
        { who: 'Narrador', text: 'Três meses depois da peneira, seu nome aparece na lista dos relacionados. Camisa 9, banco de reservas.' },
        { who: 'Válter Braga', text: 'Você entra no segundo tempo. Não tente resolver o jogo em um lance. Resolva em todos.' },
        { who: 'Você', text: 'O estádio inteiro vai saber quem eu sou antes do apito final.' },
      ],
    },
    {
      id: 3,
      title: 'O Clássico',
      subtitle: 'A torcida agora cobra',
      opponent: 'alvinegro-sp',
      difficulty: 'profissional',
      halfSeconds: 120,
      reward: { xp: 240, coins: 700 },
      objectives: [
        { type: 'win', label: 'Vença o clássico' },
        { type: 'shotGoals', shot: 'trivela', count: 1, label: 'Marque de trivela' },
      ],
      story: [
        { who: 'Narrador', text: 'Clássico estadual. A arquibancada inteira canta o nome do garoto que saiu da peneira.' },
        { who: 'Yuri Mendes', text: 'Ouvi dizer que você é a nova promessa. Hoje eu vou te mostrar o que é ser ídolo.' },
        { who: 'Válter Braga', text: 'Trivela, menino. Quando ele fechar o lado de dentro, você abre o de fora.' },
      ],
    },
    {
      id: 4,
      title: 'A Virada',
      subtitle: 'Dois gols atrás, um coração na frente',
      opponent: 'verde-palmeira',
      difficulty: 'profissional',
      halfSeconds: 120,
      startScore: { home: 0, away: 2 },
      reward: { xp: 300, coins: 900 },
      objectives: [{ type: 'win', label: 'Vire o jogo e vença' }],
      story: [
        { who: 'Narrador', text: 'Intervalo. O placar no telão é um soco no estômago: 0 a 2. O vestiário está em silêncio.' },
        { who: 'Válter Braga', text: 'Ninguém aqui precisa ser herói. Precisamos ser time. Um gol de cada vez.' },
        { who: 'Você', text: 'Me dá a bola no segundo tempo. Eu resolvo.' },
      ],
    },
    {
      id: 5,
      title: 'A Semifinal',
      subtitle: 'O gigante europeu na sua frente',
      opponent: 'real-castilla',
      difficulty: 'lenda',
      halfSeconds: 150,
      reward: { xp: 380, coins: 1200 },
      objectives: [
        { type: 'win', label: 'Elimine o Real Castilla' },
        { type: 'margin', count: 2, label: 'Vença por 2 gols de diferença' },
      ],
      story: [
        { who: 'Narrador', text: 'Semifinal continental. O Real Castilla chega invicto há dezenove jogos.' },
        { who: 'Álvaro Reyes', text: 'Tranquilo, garoto. Depois do jogo eu te dou a camisa. Se você conseguir chegar perto de mim.' },
        { who: 'Válter Braga', text: 'Eles vão te dar espaço uma vez. Uma. Não desperdice.' },
      ],
    },
    {
      id: 6,
      title: 'A Final',
      subtitle: 'Noventa minutos para entrar na história',
      opponent: 'blau-barcelona',
      difficulty: 'lenda',
      halfSeconds: 150,
      reward: { xp: 500, coins: 2000 },
      objectives: [
        { type: 'win', label: 'Conquiste o título' },
        { type: 'shotGoals', shot: 'cavadinha', count: 1, label: 'Marque de cavadinha' },
      ],
      story: [
        { who: 'Narrador', text: 'Final continental. Noventa mil pessoas. Sua família na arquibancada, com a chuteira velha pendurada no pescoço.' },
        { who: 'Válter Braga', text: 'Olha em volta, menino. Isso é o que a peneira te deu. Agora joga como você jogava na rua.' },
        { who: 'Você', text: 'Hoje o mundo aprende meu nome.' },
      ],
    },
  ],
}

export function getChapter(id) {
  return STORY.chapters.find((c) => c.id === id) || STORY.chapters[0]
}

export function applyStoryResult(progress, chapter, evaluation) {
  const stars = { ...(progress.stars || {}) }
  const completed = evaluation.filter((o) => o.done).length
  const earned = Math.min(3, 1 + completed)
  stars[chapter.id] = Math.max(stars[chapter.id] || 0, earned)
  const unlocked = Math.max(progress.unlocked || 1, Math.min(STORY.chapters.length, chapter.id + 1))
  return { ...progress, stars, unlocked }
}
