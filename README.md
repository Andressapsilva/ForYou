# ForYou Letters

## Identidade e compartilhamento social

Os arquivos originais das logos estão em `public/branding/`, junto de versões otimizadas e ícones
derivados. Para publicação, defina `VITE_SITE_URL` no ambiente de build com a URL pública absoluta
do site (por exemplo, `https://seu-dominio`). Isso fornece URLs absolutas para a imagem social e o
metadado `og:url`; sem essa configuração, a imagem usa um caminho relativo, que alguns serviços de
compartilhamento podem não interpretar.

## Feedback e apoio

Copie `.env.example` para `.env.local` e configure `VITE_WEB3FORMS_ACCESS_KEY` com a access key
criada no painel do [Web3Forms](https://web3forms.com/). Essa chave é destinada ao uso no navegador
e ficará visível no bundle publicado; não use aqui senhas ou credenciais privadas.
O e-mail opcional do feedback é enviado somente como `replyto`; quando vazio, esse campo é omitido.
`VITE_SUPPORT_URL` aceita um endereço absoluto `https://` ou `http://`. Enquanto estiver vazio ou
inválido, a mensagem de apoio continua visível, mas nenhum botão de contribuição é exibido.

Crie uma aplicação web chamada "ForYou", uma plataforma para criação de cartas digitais personalizadas.

IMPORTANTE:

- O foco desta primeira versão é EXCLUSIVAMENTE a interface, experiência do usuário e fluxo visual.

- NÃO criar banco de dados.

- NÃO implementar autenticação/login/cadastro.

- NÃO implementar backend.

- NÃO implementar pagamentos reais.

- A integração externa desta versão é limitada ao envio de feedback pelo Web3Forms.

- Utilize dados mockados e estado local apenas para demonstrar o funcionamento.

- A aplicação deve estar preparada visualmente para receber essas funcionalidades futuramente.

- Priorize qualidade visual, responsividade, microinterações e uma experiência emocional.

O compartilhamento local de cartas, incluindo limites de fotografias e tamanho da URL, está
especificado em [docs/compartilhamento-cartas-1.0.md](./docs/compartilhamento-cartas-1.0.md).

==================================================

CONCEITO

==================================================

O ForYou permite que uma pessoa crie uma carta digital personalizada para alguém especial.

A proposta é transmitir a sensação de receber uma carta física, mas de forma digital, simples e acessível.

O usuário deve conseguir:

- criar uma carta;

- informar remetente e destinatário;

- escrever uma mensagem;

- adicionar fotos;

- adicionar emojis;

- escolher um tema;

- escolher fonte;

- personalizar alguns elementos visuais;

- escolher uma animação;

- visualizar a carta antes de finalizar;

- escolher entre "Enviar por e-mail" ou "Compartilhar por link".

Nesta primeira versão, essas ações podem funcionar utilizando dados mockados/local state.

==================================================

IDENTIDADE VISUAL

==================================================

Nome da marca:

ForYou

A identidade deve transmitir:

- carinho;

- intimidade;

- elegância;

- delicadeza;

- criatividade;

- modernidade;

- sensação de presente;

- experiência emocional.

Evitar aparência infantil, excessivamente feminina ou semelhante a um site genérico de Dia dos Namorados.

A interface deve parecer um produto digital real e premium.

==================================================

PALETA DE CORES — LIGHT MODE

==================================================

Usar branco e rosa como identidade principal.

Background principal:

#FFF9FB

Superfície/cards:

#FFFFFF

Rosa principal:

#EFA3B8

Rosa de destaque:

#D96B8A

Rosa suave:

#F8DCE5

Texto principal:

#3D3035

Texto secundário:

#8A747C

Bordas:

#F0DDE3

O branco deve ser predominante e o rosa utilizado principalmente em:

- botões;

- links;

- ícones;

- detalhes;

- estados ativos;

- pequenos elementos decorativos;

- gradientes sutis.

Não utilizar rosa excessivamente saturado.

==================================================

PALETA DE CORES — DARK MODE

==================================================

Criar também um Dark Mode elegante.

Background principal:

#120E10

Superfícies/cards:

#1C1518

Superfície secundária:

#251B1F

Rosa principal:

#C96B84

Rosa destaque:

#A94F69

Rosa suave:

#432630

Texto principal:

#F8EEF1

Texto secundário:

#BFAEB4

Bordas:

#38252B

O Dark Mode deve ser sofisticado, usando preto quase absoluto com rosa escuro.

Não usar preto puro em todos os elementos. Criar profundidade utilizando diferentes tons de preto, vinho e rosa escuro.

==================================================

TIPOGRAFIA

==================================================

Usar uma combinação elegante:

- fonte sans-serif moderna para interface;

- uma fonte serifada ou manuscrita delicada para títulos de cartas e elementos emocionais.

A tipografia deve ser limpa e legível.

Evitar fontes excessivamente decorativas.

==================================================

HOME PAGE

==================================================

Criar uma landing page elegante.

Hero:

Logo:

ForYou

Headline:

"Uma carta feita por você.

Para alguém especial."

Subheadline:

"Transforme suas palavras, fotos e sentimentos em uma experiência que alguém nunca vai esquecer."

CTA principal:

"✨ Criar minha carta"

CTA secundário:

"Como funciona"

Criar uma representação visual de um envelope/cartão digital no hero.

O envelope deve ter uma pequena animação de flutuação ou movimento muito sutil.

Adicionar uma seção explicando:

"Como funciona"

1. ✍️ Personalize

Escreva sua mensagem e escolha como sua carta vai parecer.

2. 💌 Deixe especial

Adicione fotos, emojis, temas e detalhes.

3. ✨ Entregue

Envie por e-mail ou compartilhe o link da sua carta.

Adicionar uma seção visual mostrando exemplos de cartas.

Adicionar uma seção final:

"Algumas palavras merecem ser entregues de um jeito especial."

Botão:

"Criar minha carta"

Footer minimalista com:

ForYou

"Feito para aproximar pessoas."

==================================================

EDITOR DE CARTA

==================================================

Criar uma tela de criação de carta extremamente intuitiva.

Layout desktop:

- painel de personalização à esquerda;

- preview da carta à direita.

Layout mobile:

- preview no topo;

- controles abaixo;

- navegação por etapas.

Criar etapas:

1. Pessoas

2. Mensagem

3. Fotos

4. Estilo

5. Animação

6. Revisão

Na etapa "Pessoas":

Campo:

"De"

Campo:

"Para"

Exemplo:

De:

Com carinho

Para:

Alguém especial

Na etapa "Mensagem":

Área grande para escrever a carta.

Placeholder:

"Comece a escrever algo especial..."

Mostrar contador de caracteres.

Adicionar opções simples de formatação.

Na etapa "Fotos":

Permitir adicionar imagens utilizando mock/local state.

Criar área de upload visual com drag and drop.

Mostrar previews das fotos adicionadas.

Na etapa "Estilo":

Permitir escolher:

- tema;

- cor;

- fonte;

- alinhamento.

Criar alguns temas mockados:

"Blush"

"Romântico"

"Minimalista"

"Noturno"

"Flores"

"Estrelas"

Na etapa "Animação":

Criar opções:

Nenhuma

Suave

Envelope

Confetes

Corações

Estrelas

Todas as opções de animação estão disponíveis gratuitamente.

==================================================

PREVIEW DA CARTA

==================================================

O preview deve parecer uma carta física.

Mostrar:

Envelope fechado.

Ao clicar:

- envelope abre;

- papel aparece;

- carta desliza suavemente;

- conteúdo aparece;

- fotos aparecem;

- pequenas partículas podem surgir.

Essa animação pode ser apenas demonstrativa.

A carta deve conter:

"Para: Alguém especial ❤️"

"De: Com carinho"

Mensagem:

"Cada palavra dessa carta foi escolhida pensando em você..."

Fotos em estilo polaroid ou scrapbook delicado.

Adicionar pequenos elementos decorativos.

==================================================

TELA DE FINALIZAÇÃO

==================================================

Depois da criação:

Mostrar:

"✨ Sua carta está pronta!"

"Agora escolha como você quer entregá-la."

Criar dois cards:

📧

"Enviar por e-mail"

"Envie a carta diretamente para o destinatário."

🔗

"Compartilhar por link"

"Crie um link único para enviar onde quiser."

Ao escolher link:

Mostrar mock:

https://foryou.com/c/8Kx92LmP

Botão:

"Copiar link"

Mostrar toast:

"Link copiado! 💌"

Ao escolher e-mail:

Mostrar formulário:

"E-mail do destinatário"

Botão:

"Enviar carta"

Como não existe backend, mostrar uma confirmação simulada.

==================================================

MICROINTERAÇÕES

==================================================

Adicionar microinterações elegantes:

- hover nos botões;

- cards com leve elevação;

- transições suaves;

- envelope flutuando;

- animação ao selecionar tema;

- animação ao adicionar foto;

- toast ao copiar link;

- transição entre etapas;

- abertura do envelope no preview;

- pequenas partículas/corações somente quando fizer sentido.

Evitar excesso de animações.

A interface deve parecer refinada.

==================================================

RESPONSIVIDADE

==================================================

A aplicação precisa funcionar perfeitamente em:

- desktop;

- notebook;

- tablet;

- celular.

No celular, o editor deve ser reorganizado para não ficar apertado.

O preview da carta deve continuar sendo o elemento visual principal.

==================================================

DARK MODE

==================================================

Adicionar um toggle Light/Dark no header.

O usuário deve conseguir alternar entre:

☀️ Light

🌙 Dark

O Dark Mode deve utilizar a paleta:

#120E10

#1C1518

#251B1F

#C96B84

#A94F69

#432630

#F8EEF1

#BFAEB4

A mudança deve possuir uma transição suave.

==================================================

COMPONENTES

==================================================

Criar componentes reutilizáveis para:

- Navbar

- Logo

- Button

- ThemeToggle

- LetterPreview

- Envelope

- StepIndicator

- LetterEditor

- PhotoUploader

- ThemeSelector

- AnimationSelector

- DeliveryCard

- Toast

- Footer

Manter o código organizado e componentizado.

==================================================

EXPERIÊNCIA

==================================================

O resultado final deve passar a sensação de:

"Estou preparando um presente para alguém."

Não deve parecer um formulário administrativo.

O processo de criação deve ser agradável, visual e emocional.

Priorizar bastante espaço em branco, bordas arredondadas, sombras muito suaves, elementos delicados e uma hierarquia visual clara.

Não exagerar em gradientes.

Não utilizar excesso de glassmorphism.

Não utilizar visual genérico de dashboard SaaS.

O ForYou deve parecer uma marca própria.

==================================================

IMPORTANTE SOBRE O ESCOPO

==================================================

Não implementar:

- banco de dados;

- Supabase;

- autenticação;

- cadastro;

- login;

- pagamentos;

- envio real de e-mail;

- armazenamento permanente de imagens;

- backend;

- APIs externas.

Tudo deve funcionar com dados mockados e estado local.

O objetivo é criar uma demonstração visual completa do produto e do fluxo de criação de uma carta.

Priorizar a qualidade da interface e da experiência sobre funcionalidades de backend.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4452c91a-d327-4b97-a1e6-a75b69415245).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
