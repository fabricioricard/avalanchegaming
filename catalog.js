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
      id: "lobo", cat: "mousepad", name: "Lobo de Gelo", stock: 0, img: "/images/lobo.png", webp: "/images/lobo.webp", w: 1376, h: 768,
      short: "O predador do gelo em plena investida, com armadura de cristal e aurora boreal ao fundo.",
      long: [
        "O Lobo de Gelo domina o campo: um predador de armadura de cristal, em plena investida sob uma aurora boreal.",
        "Arte exclusiva da coleção Avalanche, impressa no mousepad com borda costurada para um acabamento firme e durável."
      ],
      highlights: ["Tamanho extra grande, 80 x 40 cm: cabe teclado e mouse", "Superfície speed para movimentos rápidos e precisos", "Borda com costura reforçada, mais durabilidade", "Base emborrachada antiderrapante, o mousepad não sai do lugar", "Impressão digital nítida que não desbota com o uso", "Compatível com sensores ópticos", "Arte exclusiva da coleção Avalanche, em tons de azul", "Garantia de 90 dias"]
    },
    {
      id: "dragao", cat: "mousepad", name: "Dragão de Gelo", badge: "Lançamento", stock: 1, img: "/images/dragao.png", webp: "/images/dragao.webp", w: 1376, h: 768,
      /* galeria da página do produto: foto real = sem "ill"; ill:true mostra o aviso "Imagem ilustrativa" */
      gallery: [
        { src: "/images/dragao-foto-1.webp", alt: "Mousepad Dragão de Gelo sobre uma mesa de madeira" },
        { src: "/images/dragao-foto-2.webp", alt: "Mousepad Dragão de Gelo, vista em ângulo" },
        { src: "/images/dragao-foto-3.webp", alt: "Mousepad Dragão de Gelo sobre madeira escura" },
        { src: "/images/dragao-ilustrativa.webp", alt: "Imagem ilustrativa do mousepad em uma mesa gamer com teclado e mouse", ill: true }
      ],
      short: "Asas de cristal e sopro congelante sobre as montanhas geladas. Imponente do início ao fim.",
      long: [
        "O Dragão de Gelo sobrevoa as montanhas congeladas com asas de cristal e um sopro que cobre tudo de gelo.",
        "Arte exclusiva da coleção Avalanche, impressa no mousepad com borda costurada para um acabamento firme e durável."
      ],
      highlights: ["Tamanho extra grande, 80 x 40 cm: cabe teclado e mouse", "Superfície speed para movimentos rápidos e precisos", "Borda com costura reforçada, mais durabilidade", "Base emborrachada antiderrapante, o mousepad não sai do lugar", "Impressão digital nítida que não desbota com o uso", "Compatível com sensores ópticos", "Arte exclusiva da coleção Avalanche, em tons de azul", "Garantia de 90 dias"]
    },
    {
      id: "regata", cat: "camisa", title: "Camisa Regata Gamer Preta", name: "Dragão de Fogo", badge: "Lançamento",
      sizes: ["P", "M", "G"], sizeStock: { P: 1, M: 1, G: 1 }, stock: 3,
      img: "/images/regata.png", webp: "/images/regata.webp", w: 1376, h: 768,
      /* as imagens abaixo são ilustrações (mockup). Troque por fotos reais quando tiver e tire o "ill". */
      galRatio: "4/3",
      gallery: [
        { src: "/images/regata-frente-foto.webp", alt: "Foto real da frente da Camisa Regata Gamer Preta com o Dragão de Fogo estampado" },
        { src: "/images/regata-costas-foto.webp", alt: "Foto real das costas lisas da Camisa Regata Gamer Preta" },
        { src: "/images/regata-frente-costas.webp", alt: "Ilustração da Camisa Regata Gamer Preta, frente e costas", ill: true },
        { src: "/images/regata-frente.webp", alt: "Ilustração da frente da Camisa Regata Gamer Preta com o Dragão de Fogo", ill: true },
        { src: "/images/regata-costas.webp", alt: "Ilustração das costas lisas da Camisa Regata Gamer Preta", ill: true }
      ],
      short: "Regata preta de algodão leve, com estampa grande do Dragão de Fogo na frente. Arte exclusiva da Avalanche.",
      long: [
        "Regata gamer preta, de algodão leve e feita para o calor, com estampa grande do Dragão de Fogo na frente.",
        "A estampa é em DTF, de 30 x 40 cm, centralizada. A etiqueta é a logo Avalanche Gaming, de 6 cm, impressa por dentro da nuca no lugar da etiqueta de pano, então não pinica. As costas são lisas."
      ],
      highlights: ["100% algodão, fio 30.1 penteado, 160 g/m²: leve e confortável", "Estampa frontal do Dragão de Fogo em DTF, 30 x 40 cm", "Logo Avalanche impressa por dentro da nuca, sem etiqueta de pano (não pinica)", "Costas lisas", "Tamanhos P, M e G", "Fabricação nacional", "Frete grátis para todo o Brasil", "Garantia de 90 dias contra defeito de fabricação"],
      sizeChart: { head: ["Tamanho", "Altura", "Largura"], rows: [["P", "72 cm", "50 cm"], ["M", "74 cm", "52 cm"], ["G", "75 cm", "54 cm"]],
        note: "Medidas aproximadas, podendo variar de 1 a 2 cm. Por ser 100% algodão, a peça pode encolher um pouco após a lavagem." },
      specs: [["Produto", "Camisa Regata Gamer Preta"], ["Coleção", "Avalanche"], ["Arte", "Dragão de Fogo, exclusiva Avalanche"], ["Cor", "Preta"], ["Modelo", "Regata"], ["Tecido", "100% algodão, fio 30.1 penteado"], ["Gramatura", "160 g/m²"], ["Estampa frontal", "Dragão de Fogo em DTF, 30 x 40 cm, centralizada"], ["Etiqueta", "Logo Avalanche Gaming de 6 cm impressa por dentro da nuca"], ["Costas", "Lisas"], ["Tamanhos", "P, M e G"], ["Fabricação", "Nacional"], ["Garantia", "90 dias"], ["Conteúdo da embalagem", "1 camisa regata"]]
    }
  ]
};
/* ================================================================================ */
