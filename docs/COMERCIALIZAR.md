# Linalog: o que o app faz e o que mudaria para vender

Documento vivo: entra uma linha a cada recurso novo. Termos consultados em **29/12/2026**. Regras mudam, e isto não é parecer jurídico: antes de cobrar de alguém, releia os links e consulte um advogado.

## Resumo

| Parte do app | Para vender | O que fazer |
|---|---|---|
| Música (Spotify) | **Não pode como está** | Pedir aprovação, deixar a música grátis, rever estatísticas |
| Jogos: Steam | Incerto | Pedir confirmação à Valve; trocar as consultas não oficiais à loja |
| Jogos: duração e dados (IGDB) | Só com parceria | Escrever para partner@igdb.com ou tirar a duração |
| Séries (TMDB, pronto) e filmes (planejado) | Só com acordo pago | Contratar ou não incluir |
| Livros (Google Books, planejado) | Não pode cobrar sem autorização | Pedir autorização ou trocar de fonte |
| Agenda (Google Agenda) | Exige verificação do Google | Pedir a verificação da permissão de agenda |
| Banco de dados e login (Supabase) | Sem restrição encontrada | Passar para o plano pago |

## O que está implementado

- **Base:** app instalável (PWA), funciona sem internet, temas e personalização, login com Google e sincronização pelo Supabase.
- **Hoje:** tela inicial com cartões, recado, companheiro e o que está tocando.
- **Música:** tocando agora, controles, pesquisa que toca (o som sai no Spotify da pessoa), playlists (ordenar e ocultar), músicas curtidas, curtir e adicionar a playlist, artista e música do mês, histórico por dia e por mês.
- **Jogos:** biblioteca da Steam e jogos de família ou adicionados à mão, listas, filtros, backlog com sorteio e prioridades, platina automática, resenhas, capas e banners próprios. Jogos sem final ficam em uma lista **Ongoing**.
- **Agenda:** Google Agenda (mês, dia e próximos compromissos e calendário do mês na tela Hoje), legenda própria, filtro por grupo e criação de compromissos.
  - Antes de vender: tirar os grupos padrão **Mandinga** e **BA** (são pessoais) de `src/data/agendaModelo.ts` (e o grupo fixo `ba` da segunda conta em `src/data/google.ts`).
  - **Espaços:** além do Pessoal, cada pessoa cria os seus em Personalizar, com cor e conteúdo próprios.
  - Segunda conta Google, só leitura: os compromissos dela ficam guardados no navegador. Empresas podem bloquear o acesso até o app ser verificado.
- **Finanças (só no espaço Pessoal):** dividida em Resumo (entrou, saiu, sobrou e contas a pagar), Entradas (diárias marcadas num calendário, invoices em dólar com o valor recebido em reais, entrada fixa e extras), Saídas (gastos, contas fixas e assinaturas com imagem e marca de pago; o que é fixo se repete sozinho, e a entrada fixa conta no dia sem precisar marcar) em cada cartão (fatura do mês, conferência com o que foi anotado, anexo do arquivo até 2 MB) e Guardar (caixinhas, metas e investimentos, tudo anotado à mão, sem cotação automática). A cotação não é buscada em lugar nenhum: vale o valor em reais anotado. Também há: anotar gastos (valor, forma de pagar, cartão, área e quem gastou), parcelas que caem nos meses seguintes, cartões e áreas editáveis, tetos de crédito, de débito/Pix/dinheiro e por área, totais por área, cartão e pessoa, e botão de esconder os valores. Tudo manual, sem ligação com banco.
  - Antes de vender: apagar `src/data/financas-inicial.local.json` (cartões e valor de diária pessoais que vêm de fábrica neste computador). Logos de assinaturas e imagens de cartões são enviados pela própria pessoa (o app não traz marcas de bancos ou serviços). Avisar na política de privacidade que não se deve enviar foto com o número do cartão.
  - O app lê a fatura em PDF do Banco do Brasil no próprio aparelho (pdfjs-dist, licença Apache 2.0) e mostra as compras para conferir e lembra o nome, ícone, área e pessoa escolhidos para cada loja; o layout do banco pode mudar e quebrar a leitura. Também lê o extrato da conta do Nubank e separa gastos, entradas, repasses (dinheiro de outras pessoas, com quanto cada uma ainda deve) e transferências da própria pessoa (aplicar e resgatar na caixinha entram como guardado); o arquivo do extrato não é guardado, mas os nomes de quem enviou e recebeu ficam na conta: tratar como dados de terceiros na política de privacidade. Toda entrada do mês pode ser editada (foto ou ícone, nome, valor, data, área, tipo) ou tirada; áreas podem ser criadas ali mesmo. Uber, McDonald's, iFood e outras marcas aparecem com o logo (pacote simple-icons, licença CC0; as marcas continuam sendo dos donos: conferir o uso de logos antes de vender). O salário em dólar tem nome e ícone próprios. A página inicial das finanças mostra a sobra do mês e blocos em lista (contas para pagar, quanto ainda dá para gastar, últimos gastos, para onde foi, cartões, o que entrou, guardado, a receber e, se a pessoa quiser, onde mais gastou e os últimos seis meses); cada pessoa muda a ordem e esconde blocos. O botão Adicionar registra saída (com os gastos já usados prontos para repetir), entrada ou dinheiro indo e voltando da caixinha. A pessoa informa quanto tem na conta e o app passa a somar o que entra e descontar o que ela anota ou marca como pago (o saldo é calculado, não vem do banco). A aba Relatórios tem um relatório geral (desde o mês em que a pessoa começou) e um por mês: ganho, gasto, sobra e caixinha comparados com o mês anterior, origem do dinheiro, forma de pagar, áreas, cartões, maiores gastos, contas fixas, caixinhas, gastos para empresas, parcelas que ainda vão cair e metas financeiras para marcar; meses anteriores ao começo aparecem como sem informação. Verde, vermelho e dourado sinalizam como foi, e guardar na caixinha ganha uma comemoração. No fim do mês a sobra pode ser mandada para uma caixinha sem mudar o saldo da conta. As janelas de adicionar e da caixinha são grandes, com o saldo antes e depois. No computador de quem desenvolve, `faturas/sobra-do-mes.json` lança uma sobra: é um atalho local, fora do pacote publicado. As áreas são cartões com foto, cor, teto e lançamentos. Saídas é dividida em quatro seções: cartões (escolhe o cartão e anota nele), contas fixas, assinaturas (com o cartão de cada uma) e o que as empresas devem devolver. Ao anotar, o cartão vem conforme a forma de pagar. O que vem da Mandinga tem aba própria (reconhecido pelo nome): antes de vender, trocar por fontes de renda que cada pessoa cria e nomeia. **Ainda não feito:** ler faturas e extratos de outros bancos. A fatura anexada tem dados pessoais e é sincronizada com a conta: citar na política de privacidade. O botão de esconder só cobre a tela; os dados não têm criptografia própria.
- **Ainda não feito:** trabalho (ClickUp), hábitos, saúde, filmes, livros, metas e diário.

## Spotify (o maior obstáculo)

[Política](https://developer.spotify.com/policy) · [Termos](https://developer.spotify.com/terms) · [Níveis de acesso](https://developer.spotify.com/documentation/web-api/concepts/access-tiers)

**Limite de pessoas hoje:** você e mais 5, cadastradas no painel do Spotify, e a dona do app precisa de Premium. Para qualquer pessoa usar, o nível "Business" exige empresa registrada, verificação e aprovação, sem garantia.

**Para vender:**

1. **Não colocar tocador dentro do app** (Web Playback SDK). Foi testado e retirado; app que toca música não pode ser comercial nem vendido.
2. **Não cobrar pela parte de música.** Sem tocador próprio, a política permite cobrar pelo app, mas não por um recurso em que o Spotify seja parte importante. Na prática, Música teria de ser grátis.
3. **Pedir o nível Business** antes de abrir ao público.

**Atenção, vale já no uso pessoal:** a política proíbe analisar o conteúdo do Spotify e criar estatísticas de audição, e os termos proíbem guardar cópias ou bancos de dados desse conteúdo. O histórico por dia e por mês, as "mais repetidas" e a contagem de minutos fazem isso. O risco é o Spotify bloquear o acesso do app. O caminho seguro é tirar o histórico guardado e ficar com o artista e a música do mês, que o próprio Spotify calcula.

**Se continuar com o Spotify:** mostrar a marca do Spotify como fonte, com link para cada música; não usar nome parecido com "Spotify" nem a palavra "Wrapped"; ter um botão de desconectar que apague os dados da pessoa em até 5 dias.

## Steam

[Termos da Web API](https://steamcommunity.com/dev/apiterms)

- Gratuita, até 100 mil chamadas por dia. Os termos falam em "uso pessoal" de quem usa o app e não dizem nada claro sobre venda: **pergunte à Valve por escrito**.
- Exige política de privacidade e não pode parecer afiliado à Valve.
- **Resenhas e jogados recentes são lidos das páginas públicas do perfil, não da API.** Podem parar quando a Steam mudar a página, e antes de vender é preciso confirmar se esse uso é permitido.
- A busca, os detalhes e as resenhas vêm de endereços da loja que a Valve **não documenta**. Podem parar sem aviso; para um produto pago, o ideal é substituí-los.
- Capas e banners são arte das editoras, carregada dos servidores da Steam. Confirme o direito de usá-los, principalmente em propaganda.

## IGDB (duração dos jogos e dados)

[Documentação](https://api-docs.igdb.com): grátis só para uso não comercial. Comercial exige parceria (partner@igdb.com).

O link para o HowLongToBeat foi retirado. Os termos desse site não puderam ser lidos; não use dados dele sem autorização.

## Notícias de jogos

- O widget de Novidades mostra títulos das notícias oficiais da Steam, com link para a página original. Conferir os termos da Steam Web API antes de vender.

## Datas do TV Time

- Sorteio de série para terminar ou começar, com filtro por episódios que faltam e por gênero.
- Recap anual com dias de maratona, dia da semana favorito, primeira e última do ano, descobertas, notas e casais.
- Pessoas da vida: cadastro com nome e foto, marcação de com quem viu cada filme (e cada vez), cada episódio e cada jogo, tela "Com quem" em Mídia para filtrar por pessoa, companhia do ano, de cada mês e maratona com cada pessoa no Recap (tocar na companhia abre tudo o que viram juntos), e companhia favorita no Recap. São dados de terceiros: citar na política de privacidade.
- Botão "Desfazer" nas fichas de filme e série, para voltar um toque errado.
- Datas de série aproximadas (dia, mês e ano, só o ano ou sem data), por episódio ou na temporada inteira.
- Quadro "Maratona com" também na tela "Com quem", juntando filmes, séries e jogos com a pessoa.
- Som curto ao clicar, gerado pelo próprio app (sem arquivos de terceiros), com opção de desligar em Personalizar.
- Personalizar dividido em abas (Aparência, Tela Hoje, Pessoas, Conexões, Conta e dados), com as contas ligadas (Spotify, Steam, Google Agenda) num lugar só.
- Nome de cada seção do menu editável (junto do ícone), em Personalizar.
- Seletor de cores próprio (no visual do app), cor dos ícones (geral e por seção), cor dos cartões e tamanho da letra. Conexões (Spotify, Steam, Google Agenda) numa lista só, com o estado de cada conta.
- Temas prontos (Noite estrelada, Aurora boreal, Pôr do sol, Café, Praia, Sakura e Floresta), com fundos, banner e imagem de mural desenhados pelo próprio app, sem imagens de terceiros. As fotos da pessoa não são apagadas.
- Pessoas ordenadas automaticamente por quem mais fez companhia.
- Grupos de pessoas (marcar o grupo inteiro de uma vez) e rostos em fileira de arrastar.
- Ordem das pessoas editável, selo de "com companhia" nas capas e tela "Com quem" no desenho das telas de séries e jogos, com contadores e "Juntos por último".
- Visuais salvos: a pessoa guarda várias personalizações (cores, fotos e textos) com nome e troca quando quiser.
- Filmes: lista, quero ver, reprises com data, opinião, queridinhos, sorteio, Recap anual e importação do TV Time.
- Recomendações de séries e filmes a partir do que a pessoa viu e gostou (dados do TMDB, sem custo de IA), com "Não tenho interesse".
- Livros: estante (lendo, quero ler, lidos, abandonados), notas, resenhas, "Parei na página", cartão da leitura na tela Hoje e retrospectiva de cada ano, atualizações de leitura (humor, frase, página ou %), formato (físico, Kindle, PDF, e-book, emprestado…) e estante de casa com prateleiras que dá para nomear e arrumar arrastando, releitura, empréstimo (para quem e desde quando), Kindle, gêneros (vêm da busca da Apple), tags criadas pela pessoa para filtrar e meia estrela, estante com filtros (situação, favoritos, desejados, meta de leitura, formatos, tags, ano) e ordem arrastável. A importação da estante (CSV do Skoob) hoje só acontece no computador de desenvolvimento, sem botão no app: um cliente novo precisaria dela de volta para trazer os livros. A busca e as capas usam a API de busca da Apple (iTunes) e a Open Library, sem chave: antes de vender, conferir os termos e os limites das duas (a Apple só libera as capas para divulgar os itens da loja dela).
- Livros: meta de leitura do ano numa tela animada (contagem regressiva, jornada até a chegada, ritmo por mês e por dia, mês a mês, lista escolhida e conquistas), sorteio do próximo livro (quero ler ou meta, só o que tem na prateleira e/ou no Kindle, por tamanho e gênero) e capa de cada gênero escolhida pela pessoa. As capas que faltam são buscadas sozinhas, sem botão.
- Gêneros de séries e filmes podem ser reordenados, renomeados, apagados, trazidos de volta e ter a capa escolhida.
- Barra de episódios que faltam em "Assistindo agora".
- Reprises: cada episódio revisto fica anotado com o dia, e o Recap anual mostra as séries queridinhas e as mais revistas.
- Cada vez que um episódio ou uma temporada foi vista (1ª, 2ª, 3ª...) tem a própria data, que dá para escolher e mudar.
- Finanças: ícones separados por tipo (assinaturas, compras, transporte, bancos e cartões, tecnologia, beleza...), e ícone próprio com emoji ou foto.
- Finanças: antecipar parcela (com marca de antecipada), gasto da empresa com lista do que falta reembolsar, áreas sugeridas pelo nome do gasto, busca e filtros nos lançamentos.
- Finanças reconhece lojas e tipos de gasto pelo nome (ícone e área), inclusive no que já estava salvo.
- Moldura da foto de perfil: cor, grossura, acabamento, estilos prontos ou imagem própria.
- Agenda: vencimentos de fatura, contas, assinaturas e entradas fixas aparecem sozinhos nos dias certos.
- Livros: estante personalizável (móvel, cores e letra das lombadas, tamanho, cor por livro) e importação da lista do Kindle por arquivo ou texto colado. A Amazon não oferece API para a biblioteca, então não prometer sincronização automática.
- Assinaturas: um gasto vira assinatura num toque, conta sozinha todo mês (sem repetir o que veio na fatura) e pode ser cancelada escolhendo o último mês.
- Assinaturas: o gasto marcado com a área Assinaturas entra sozinho na lista, e a lista mostra também as que só começam num mês adiante.
- Relatórios: gráficos de pizza e colunas, o crédito dos próximos meses detalhado por cartão e parcela, e uma janela para antecipar parcelas na fatura escolhida.
- Lançamento rápido: assinaturas, contas fixas e gastos frequentes prontos para anotar com um toque, e o total de assinaturas por mês.
- **Antes de vender:** as regras de reconhecimento têm lojas locais e escolhas pessoais (por exemplo, Subway mostrar o ícone do iFood e consórcio ser de carro); revisar para o público geral.
- **Antes de vender:** os nomes das empresas para reembolso (BA e Mandinga) estão fixos no código; cada pessoa precisa poder cadastrar as suas.
- **Antes de vender:** os logos e siglas de marcas (streamings, lojas, bancos) são marcas registradas. Servem para a pessoa reconhecer o gasto, mas vale uma conferência jurídica e não usá-los na propaganda.
- As datas vêm de `src/data/tvtime-datas.local.json` (e as reprises de `tvtime-reprises.local.json`), arquivos pessoais que acabam dentro do app gerado. **Apagar antes de publicar** (depois que as datas estiverem salvas na conta).
- O mesmo vale para `src/data/tvtime-filmes.local.json` (filmes) e `ajuste-datas.local.json`: apagar antes de publicar.

## TMDB (séries)

- A plataforma onde cada série passa vem do **JustWatch** (pelo TMDB) e **exige crédito ao JustWatch** no app; incluir junto do crédito do TMDB.
- O aviso de episódio novo só funciona com o app aberto. Aviso com o app fechado precisa de app publicado e de um serviço no servidor que envie notificações.

- A API é gratuita para uso não comercial; **para vender é preciso um acordo comercial com o TMDB**.
- **Falta pôr no app o crédito exigido:** o aviso de que os dados vêm do TMDB e que o app não é endossado nem certificado por ele, com o logotipo oficial. Saiu da tela de Séries a pedido; pode ficar numa parte de "Sobre" ou "Créditos".

## Google Agenda

A permissão de ler e criar na agenda é considerada sensível pelo Google ([regras](https://support.google.com/cloud/answer/13463073), não relidas). Em modo de teste, só entram as contas cadastradas no Google Cloud. Para abrir ao público, é preciso publicar o app, ter política de privacidade num domínio próprio e passar pela verificação do Google.

## Planejados

- **TMDB** ([termos](https://www.themoviedb.org/api-terms-of-use)): uso comercial só com acordo por escrito, e cobrar pelo app já conta. Exige crédito e logo, e não permite guardar dados por mais de 6 meses.
- **Google Books** ([termos](https://developers.google.com/books/terms)): não se pode cobrar pelo app sem autorização do Google.
- **ClickUp e outros:** conferir os termos quando forem feitos.

## Supabase

[Planos](https://supabase.com/pricing): não há restrição comercial na página de preços (os termos de serviço não foram lidos). O grátis pausa após 1 semana sem uso e não tem backup automático; o Pro começa em US$ 25 por mês.

## O que é nosso ou de licença livre

- React, Vite, Supabase (biblioteca), ícones Lucide e as fontes (Inter, Lora, Nunito, Quicksand) têm licenças abertas que permitem venda. Inclua os avisos de licença numa tela "Sobre".
- O som do sorteio é gerado pelo próprio app.
- **Conferir:** a origem e a licença das imagens dos gatinhos (`src/assets/pets`).

## Antes de vender, de qualquer jeito

1. Política de privacidade e termos de uso, de acordo com a LGPD.
2. Exportar e apagar a conta e os dados.
3. Revisão de segurança, principalmente por causa das finanças e, depois, da saúde (dados sensíveis).
4. Empresa registrada, forma de cobrança e suporte.
5. Conferir se o nome "Linalog" está livre (marca e domínio).
- Recap do ano em stories (botão na tela Mídia): músicas, episódios, filmes, livros e jogos, com os favoritos e o mês mais movimentado. Usa só os dados da própria pessoa; as músicas contam a partir do dia em que o app começou a guardar. A música mais ouvida toca durante os stories (trecho de 30 s do catálogo da Apple, iTunes Search API, que recebe só o nome da música e do artista): antes de vender, conferir os termos de uso das prévias, que pedem link para a loja da Apple, e citar o envio na política de privacidade. Cada assunto tem uma música diferente entre as mais ouvidas, com passagem suave. Usa banners da Steam e do TMDB no fundo (imagens de terceiros: conferir os termos) e a fonte Playfair Display (licença OFL). Termina num cartaz com os tops de tudo, que a pessoa salva como imagem (as capas são de terceiros: conferir os termos antes de vender). Para os jogos do ano, a ponte da Steam consulta a retrospectiva da Steam (ISaleFeatureService/GetUserYearInReview, sem documentação oficial: não depender dela) e as datas das conquistas.
- Livros: a ficha guarda como o livro chegou (comprado, presente e de quem, achado). Os emprestados mostram o rosto de quem está com eles.
- Personalizar: o fundo pode ser de uma cor só.

- Livros: atualizações de leitura com cara de postagem (porcentagem, capa, humor e comentário opcional), com um feed na tela de Livros em três abas (Recentes, Atualizações de leitura e Resenhas), e a data em que começou anotada sozinha.
- Cartão Destaque na tela Hoje: um queridinho (série, filme, jogo ou livro), escolhido no modo de edição.
- Próximos compromissos na tela Hoje: três por vez, com horário, e "Ver mais".
- Temas automáticos com a arte das séries, filmes e jogos da pessoa (fundo, banner, mural, cor, contraste, letra e ícones), foto de perfil própria por tema se a pessoa quiser, com busca, opção de tirar itens da lista e de salvar os ajustes no próprio tema. As imagens vêm do TMDB e da Steam na hora e não são empacotadas no app; antes de vender, conferir se os termos das duas permitem esse uso como decoração.
- Fontes incluídas no app (Nunito, Quicksand, Lora, Inter, Fraunces, Cormorant Garamond, Raleway, Josefin Sans, Outfit, Exo 2, Playfair Display, Merriweather, Montserrat, Dancing Script e Cinzel): todas pelo Fontsource, com licença SIL OFL, que permite uso comercial; manter o aviso de licença.

- Livros: escolher vários de uma vez e mandar para uma estante ou para o Kindle (desenho do aparelho com as capas); quem já tem lugar não aparece na escolha. Três abas (Minha estante, Meu Kindle e Não tenho mais), com listas para "Não tenho mais" e "Li de outra pessoa", que não contam na estante.
- Livros: trazer a biblioteca do Kindle pelo catálogo CSV do Calibre.
- Livros: livro emprestado aparece apagado, dizendo com quem está; a lombada pega a cor da capa.
- Livros: trazer as capas direto da pasta da biblioteca do Calibre.
- Livros: selo na capa de quem só existe no Kindle.
- Livros: datas de leitura com o dia, só o mês ou só o ano.
- Livros: resenha com título.
- Livros: ver por autor e juntar os parecidos (autor ou gênero) em cada estante.
- Livros: os botões de importar do Kindle e do Calibre saíram da tela depois do primeiro uso; para vender, voltar com a importação em Ajustes.
- Livros: data digitada (dia, mês ou ano) e atualizar a leitura sem gerar postagem.
- Filmes: situação "Assistindo" para o que parou no meio.
- Pesquisa: o que começa com o digitado vem primeiro, ignora acento, aceita uma letra errada e mostra antes o que já é seu.
- Livros: lista dos lidos sem número de páginas, com preenchimento ali mesmo.
- Séries: a data de um episódio pode valer para a temporada ou a série toda.
- Agenda: editar nome, data e categoria e excluir compromissos dentro do app.
