# Especificação técnica: compartilhamento de cartas ForYou 1.0

## Escopo

O compartilhamento é executado inteiramente no navegador. Não há banco de dados, backend,
armazenamento de arquivos ou API externa. A rota `/carta` reconstrói a carta a partir do fragmento
(`#`) da URL; o conteúdo não é enviado ao servidor na requisição da página.

O fragmento usa `#v=1&data=...`: JSON com campos explícitos e versão, compactado com zlib
(`fflate`) e codificado em Base64 URL-safe. IDs internos das fotos não são enviados. Emojis e texto
são preservados. A página reutiliza a prévia da carta; links anteriores ao formato versionado
continuam sendo aceitos.

## Limites

| Item                                         |                 Limite |
| -------------------------------------------- | ---------------------: |
| Fotografias por carta                        |                      3 |
| Tamanho de cada fotografia comprimida        | 500.000 bytes (500 KB) |
| Tamanho total das fotografias comprimidas    | 1.000.000 bytes (1 MB) |
| Maior dimensão da fotografia comprimida      |               1.200 px |
| URL absoluta completa, incluindo o fragmento |     220.000 caracteres |
| JSON após descompactação                     |        1.500.000 bytes |

O tamanho da URL é medido depois da serialização e codificação, incluindo origem, caminho, texto,
emojis, configurações e dados das fotografias. O teto de URL é independente dos limites individuais
e agregados das fotografias.

## Tratamento das fotografias

1. As fotografias originais permanecem no estado do editor.
2. Ao finalizar a carta, cada fotografia é redimensionada para que sua maior dimensão não exceda
   1.200 px e comprimida em uma cópia temporária.
3. WebP é o formato preferido. JPEG é usado como alternativa quando WebP não estiver disponível.
   A compressão reduz a qualidade e, se necessário, as dimensões da cópia até atingir o limite.
4. As fotografias só são incluídas quando todas respeitam os limites por arquivo e em conjunto.
5. Se uma fotografia não puder ser comprimida, exceder o limite individual, ou se o conjunto exceder
   o limite total, nenhuma fotografia é incluída no link.
6. Se as fotografias comprimidas fizerem a URL ultrapassar o teto total, elas também são removidas
   do link e a URL é recalculada sem fotografias.
7. Em qualquer omissão, a interface informa que as fotografias estarão disponíveis somente no PDF.
   A carta original continua no editor e o PDF é gerado a partir dela, sem reutilizar as cópias
   comprimidas.

Se a URL ainda exceder o teto depois de removidas as fotografias, o link não é disponibilizado. A
interface informa que o texto ou as legendas precisam ser reduzidos.

O botão de compartilhamento permanece desabilitado durante a compressão e validação. Ele só é
habilitado quando existe uma URL pronta dentro do limite; uma carta textual acima do limite não
pode ser compartilhada por link.

## Validação do link recebido

Antes de renderizar uma carta, a página verifica a versão, o tamanho total da URL e o limite de saída
durante a descompactação. Verifica também a integridade Adler-32, os campos e valores permitidos, o
número de fotografias, MIME, assinatura, bytes e dimensões das imagens. Payload ausente, inválido ou
fora dos limites resulta em uma tela de erro; não é interpretado como conteúdo HTML. Links legados
não versionados usam o limite anterior de URL de 1.500.000 caracteres para preservar compatibilidade.

## Privacidade e compatibilidade

O fragmento fica na URL compartilhada e qualquer pessoa que a receber poderá abrir a carta. O
conteúdo não é criptografado, não pode ser revogado pelo ForYou e pode ficar visível no histórico do
navegador ou nos aplicativos nos quais o link for colado. O fragmento não é enviado ao servidor
junto com a requisição da página.

Links com fotografias podem ser grandes. Aplicativos externos de mensagens ou e-mail podem impor
limites próprios; o ForYou garante apenas que a URL gerada não exceda o teto definido acima.

O compartilhamento do link usa a folha nativa do navegador quando disponível; caso contrário, o
link é copiado. Também há um botão separado para copiar. Gmail, Outlook e o aplicativo padrão
abrem uma mensagem com o link, mas o envio precisa ser concluído pela pessoa. O PDF deve ser
baixado e anexado manualmente. Links longos podem ultrapassar os limites dos provedores de e-mail.

O gerador existente de PDF usa as fotos originais do editor como entrada, mas as transforma em
recortes quadrados JPEG de até 900 px; não utiliza as cópias comprimidas para o link. Falhas ao
carregar fotos impedem a geração, em vez de omitir conteúdo silenciosamente. Legendas longas
continuam abaixo das fotos e podem ocupar várias páginas.
O gerador de PDF existente remove emojis do texto e das legendas; os emojis são preservados na carta
interativa.

## Testes

Execute `npm test` na raiz do projeto. Os testes cobrem serialização, preservação de emojis,
redimensionamento máximo, omissão de fotografias quando necessário e bloqueio de URLs acima do
limite.
