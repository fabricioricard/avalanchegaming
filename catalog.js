/* ============ CATÁLOGO: edite aqui para cadastrar ou alterar produtos ============ */
const CATALOG = {
  /* "stock" de cada item = estoque INICIAL (só para o Google). O estoque real é ajustado no /admin. */
  price: 99,
  /* Dados técnicos que aparecem em "Especificações" de todos os produtos.
     Preencha o que quiser mostrar; o que ficar vazio ("") não aparece. */
  specs: {
    medidas:   "80 x 40 cm (80 cm de comprimento por 40 cm de largura)",
    espessura: "3 mm",
    material:  "Superfície em tecido speed, base de neoprene",
    base:      "Emborrachada, antiderrapante",
    acabamento:"Borda com costura reforçada (overlock)",
    impressao: "Digital de alta qualidade, não desbota com o uso",
    apoio:     "Não",
    sensores:  "Compatível com sensores ópticos",
    garantia:  "90 dias",
    embalagem: "1 mousepad"
  },
  items: [
    {
      id: "lobo", name: "Lobo de Gelo", stock: 0, img: "/images/lobo.png", webp: "/images/lobo.webp", w: 1376, h: 768,
      short: "O predador do gelo em plena investida, com armadura de cristal e aurora boreal ao fundo.",
      long: [
        "O Lobo de Gelo domina o campo: um predador de armadura de cristal, em plena investida sob uma aurora boreal.",
        "Arte exclusiva da coleção Avalanche, impressa no mousepad com borda costurada para um acabamento firme e durável."
      ],
      highlights: ["Tamanho extra grande, 80 x 40 cm: cabe teclado e mouse", "Superfície speed para movimentos rápidos e precisos", "Borda com costura reforçada, mais durabilidade", "Base emborrachada antiderrapante, o mousepad não sai do lugar", "Impressão digital nítida que não desbota com o uso", "Compatível com sensores ópticos", "Arte exclusiva da coleção Avalanche, em tons de azul", "Garantia de 90 dias"]
    },
    {
      id: "dragao", name: "Dragão de Gelo", badge: "Lançamento", stock: 1, img: "/images/dragao.png", webp: "/images/dragao.webp", w: 1376, h: 768,
      /* galeria da página do produto: foto real = sem "ill"; ill:true mostra o aviso "Imagem ilustrativa" */
      gallery: [
        { src: "/images/dragao-foto-1.webp", alt: "Mousepad Dragão de Gelo sobre uma mesa de madeira" },
        { src: "/images/dragao-foto-2.webp", alt: "Mousepad Dragão de Gelo, vista em ângulo" },
        { src: "/images/dragao-foto-3.webp", alt: "Mousepad Dragão de Gelo sobre madeira escura" },
        { src: "/images/dragao.webp", alt: "Arte do Dragão de Gelo", art: true },
        { src: "/images/dragao-ilustrativa.webp", alt: "Imagem ilustrativa do mousepad em uma mesa gamer com teclado e mouse", ill: true }
      ],
      short: "Asas de cristal e sopro congelante sobre as montanhas geladas. Imponente do início ao fim.",
      long: [
        "O Dragão de Gelo sobrevoa as montanhas congeladas com asas de cristal e um sopro que cobre tudo de gelo.",
        "Arte exclusiva da coleção Avalanche, impressa no mousepad com borda costurada para um acabamento firme e durável."
      ],
      highlights: ["Tamanho extra grande, 80 x 40 cm: cabe teclado e mouse", "Superfície speed para movimentos rápidos e precisos", "Borda com costura reforçada, mais durabilidade", "Base emborrachada antiderrapante, o mousepad não sai do lugar", "Impressão digital nítida que não desbota com o uso", "Compatível com sensores ópticos", "Arte exclusiva da coleção Avalanche, em tons de azul", "Garantia de 90 dias"]
    }
  ]
};
/* ================================================================================ */
