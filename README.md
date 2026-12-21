# ForYou 💌

O ForYou é uma plataforma gratuita para criar e compartilhar cartas digitais personalizadas.
Transforme palavras e fotografias em uma lembrança especial, sem precisar criar uma conta.

**[Acesse o ForYou](https://foryou-gamma-tan.vercel.app)**

## Funcionalidades

- Criação de cartas com blocos de texto e até cinco fotografias.
- Ajuste de enquadramento, zoom, rotação e legendas das fotos.
- Temas, cores, fontes, emojis e animações para personalizar a carta.
- Pré-visualização em tempo real e abertura da carta em um envelope digital.
- Download em PDF e compartilhamento por link ou aplicativo de e-mail.
- Exemplos de cartas para começar com inspiração.
- Interface responsiva, com modos claro e escuro.
- Formulário de feedback e espaço para apoio voluntário à desenvolvedora.

## Como funciona

1. Acesse o ForYou e escolha **Criar minha carta**.
2. Escreva sua mensagem, adicione fotos e personalize o estilo.
3. Confira a pré-visualização e escolha como compartilhar.

O compartilhamento por e-mail abre uma mensagem no serviço escolhido; o envio é concluído pela
pessoa usuária. Para enviar o PDF, é necessário baixá-lo e anexá-lo manualmente.

## Privacidade e limites

As cartas são processadas no navegador e não são armazenadas em um banco de dados do ForYou.
O conteúdo compartilhado fica no próprio link: qualquer pessoa com acesso a ele pode ler a carta.
Ele não é criptografado e não pode ser revogado pelo ForYou.

As imagens são comprimidas para o compartilhamento. Se ultrapassarem os limites do link, a carta
é compartilhada sem as fotos e a interface avisa que elas estarão disponíveis apenas no PDF.
Serviços externos também podem impor limites próprios ao tamanho dos links.

## Tecnologias

- React e TypeScript
- TanStack Start e TanStack Router
- Vite e Nitro
- Tailwind CSS e componentes Radix UI
- jsPDF para geração de PDF
- Web3Forms para envio de feedback

## Desenvolvimento local

É necessário ter Node.js **20.19 ou superior na linha 20**, ou **22.12 ou superior**, e npm instalados.

```sh
git clone https://github.com/Andressapsilva/ForYou.git
cd ForYou
npm install
npm run dev
```

O Vite informará o endereço local no terminal.

### Configuração opcional

Copie `.env.example` para `.env.local` e configure as variáveis conforme necessário:

| Variável | Finalidade |
| --- | --- |
| `VITE_WEB3FORMS_ACCESS_KEY` | Access key fornecida pelo [Web3Forms](https://web3forms.com/) para receber feedback. A chave é pública no bundle; não use senhas nem credenciais privadas. |
| `VITE_SUPPORT_URL` | Link de contribuição voluntária em `https://` ou `http://`. Sem um endereço válido, o botão de apoio não é exibido. |
| `VITE_SITE_URL` | URL pública absoluta para os metadados e a imagem de compartilhamento social, por exemplo `https://foryou-gamma-tan.vercel.app`. |

O e-mail opcional informado no feedback é usado como endereço de resposta (`replyto`), não como
destinatário. Sem a access key, o envio de feedback não fica disponível.

### Comandos

```sh
npm test          # Executa os testes automatizados
npm run lint      # Verifica o código com ESLint
npm run build     # Gera o build de produção
npm run preview   # Inicia o preview do build de produção
```

## Lovable

Este projeto foi criado com [Lovable](https://lovable.dev) e pode ser desenvolvido também no
[editor Lovable](https://lovable.dev/projects/4452c91a-d327-4b97-a1e6-a75b69415245).
