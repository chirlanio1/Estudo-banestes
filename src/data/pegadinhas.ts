/**
 * Caça à pegadinha: afirmações no estilo FCC. O trecho entre [[ ]] é o erro plantado; `certo` é como deveria ser.
 * Afirmações sem [[ ]] estão corretas (o jogador deve tocar em "Está correta").
 * Conteúdo conferido nas mesmas fontes dos resumos (kits); itens que dependem de norma recente ficam de fora.
 */
export interface Afirmacao {
  id: string;
  topico: string;
  texto: string;
  certo?: string;
  explic: string;
}

export const AFIRMACOES: Afirmacao[] = [
  // Banco de dados
  { id: 'a-bd1', topico: 'bd-sql', texto: 'A cláusula [[WHERE]] filtra grupos formados pelo GROUP BY, permitindo usar funções de agregação na condição.', certo: 'HAVING', explic: 'WHERE filtra linhas antes do agrupamento; HAVING filtra grupos depois.' },
  { id: 'a-bd2', topico: 'bd-sql', texto: 'A função COUNT(coluna) [[considera]] os valores nulos da coluna na contagem.', certo: 'ignora', explic: 'COUNT(coluna) ignora NULL; COUNT(*) conta todas as linhas.' },
  { id: 'a-bd3', topico: 'bd-sql', texto: 'O comando TRUNCATE remove todas as linhas de uma tabela e é classificado como [[DML]].', certo: 'DDL', explic: 'TRUNCATE é DDL. DELETE é DML.' },
  { id: 'a-bd4', topico: 'bd-sql', texto: 'Para testar se um valor é nulo, usa-se o operador IS NULL, pois a comparação "= NULL" nunca resulta verdadeira.', explic: 'Correta. Comparar com NULL resulta em "desconhecido".' },
  { id: 'a-bd5', topico: 'bd-normalizacao', texto: 'A terceira forma normal elimina as dependências [[parciais]] de atributos não chave em relação à chave primária.', certo: 'transitivas', explic: '2FN elimina dependências parciais; 3FN elimina as transitivas.' },
  { id: 'a-bd6', topico: 'bd-transacoes', texto: 'Na sigla ACID, a [[atomicidade]] garante que uma transação confirmada permanece gravada mesmo após falha do sistema.', certo: 'durabilidade', explic: 'Durabilidade: o que foi confirmado não se perde. Atomicidade: tudo ou nada.' },
  { id: 'a-bd7', topico: 'bd-sqlavancado', texto: 'Diferentemente de RANK, a função DENSE_RANK [[pula]] posições após um empate.', certo: 'não pula', explic: 'RANK pula (1, 2, 2, 4); DENSE_RANK não pula (1, 2, 2, 3).' },
  { id: 'a-bd8', topico: 'bd-sqlavancado', texto: 'O operador UNION ALL [[elimina]] as linhas duplicadas do resultado.', certo: 'mantém', explic: 'UNION elimina duplicatas; UNION ALL mantém todas as linhas.' },
  { id: 'a-bd9', topico: 'bd-dw', texto: 'No esquema estrela, a tabela fato central se liga a tabelas de dimensão, em geral desnormalizadas.', explic: 'Correta. No floco de neve as dimensões são normalizadas.' },
  // Programação
  { id: 'a-pr1', topico: 'prog-oo', texto: 'A sobrecarga de métodos é resolvida em tempo de [[execução]], conforme o tipo real do objeto.', certo: 'compilação, pela assinatura', explic: 'Sobrecarga: compilação. Sobrescrita: execução (ligação dinâmica).' },
  { id: 'a-pr2', topico: 'prog-java', texto: 'Em Java, o operador == aplicado a dois objetos String compara o [[conteúdo]] das strings.', certo: 'as referências', explic: '== compara referências; equals() compara o conteúdo.' },
  { id: 'a-pr3', topico: 'prog-java', texto: 'Em Java, exceções do tipo RuntimeException [[precisam]] ser declaradas com throws ou tratadas.', certo: 'não precisam', explic: 'RuntimeException é não checada. As checadas (ex.: IOException) precisam.' },
  { id: 'a-pr4', topico: 'prog-java', texto: 'O bloco finally é executado mesmo quando há um return dentro do bloco try.', explic: 'Correta (exceto se o programa for encerrado, como em System.exit).' },
  { id: 'a-pr5', topico: 'prog-python', texto: 'Em Python, a expressão lista[1:4] devolve os elementos dos índices 1 a [[4]].', certo: '3', explic: 'O fatiamento exclui o índice final.' },
  { id: 'a-pr6', topico: 'prog-python', texto: 'Em Python, tuplas e strings são [[mutáveis]].', certo: 'imutáveis', explic: 'Listas, dicionários e conjuntos são mutáveis; tuplas e strings, não.' },
  { id: 'a-pr7', topico: 'prog-solid', texto: 'O princípio da [[Responsabilidade Única]] afirma que entidades devem estar abertas para extensão e fechadas para modificação.', certo: 'Aberto/Fechado (OCP)', explic: 'Essa é a definição do OCP. SRP: uma classe, um motivo para mudar.' },
  { id: 'a-pr8', topico: 'prog-git', texto: 'O comando git [[fetch]] baixa as alterações do repositório remoto e as integra automaticamente à branch atual.', certo: 'pull', explic: 'fetch só baixa; pull = fetch + merge (ou rebase).' },
  { id: 'a-pr9', topico: 'prog-git', texto: 'O git revert cria um novo commit que desfaz as alterações de um commit anterior, sem reescrever o histórico.', explic: 'Correta. Por isso é seguro em branches compartilhadas.' },
  // Engenharia de software
  { id: 'a-es1', topico: 'es-scrum', texto: 'Segundo o Guia do Scrum, quem pode cancelar a Sprint é o [[Scrum Master]].', certo: 'Product Owner', explic: 'Somente o Product Owner pode cancelar a Sprint.' },
  { id: 'a-es2', topico: 'es-scrum', texto: 'A Daily Scrum é um evento de até [[30]] minutos para os Desenvolvedores.', certo: '15', explic: 'Daily: 15 minutos, todos os dias da Sprint.' },
  { id: 'a-es3', topico: 'es-scrum', texto: 'No Guia do Scrum 2020, o compromisso do Product Backlog é a [[Definição de Pronto]].', certo: 'Meta do Produto', explic: 'PB → Meta do Produto; SB → Meta da Sprint; Incremento → Definição de Pronto.' },
  { id: 'a-es4', topico: 'es-testes', texto: 'O teste beta é realizado no ambiente do [[desenvolvedor]], com a supervisão dele.', certo: 'usuário, sem o desenvolvedor', explic: 'Alfa: ambiente do desenvolvedor. Beta: ambiente do usuário.' },
  { id: 'a-es5', topico: 'es-testes', texto: 'No teste [[caixa-preta]], os casos de teste são projetados a partir da estrutura interna do código.', certo: 'caixa-branca', explic: 'Caixa-branca usa o código; caixa-preta usa só a especificação.' },
  { id: 'a-es6', topico: 'es-uml', texto: 'Na UML, a composição é representada por um losango [[vazio]] na extremidade do todo.', certo: 'preenchido', explic: 'Losango vazio: agregação. Preenchido: composição.' },
  { id: 'a-es7', topico: 'es-uml', texto: 'Em casos de uso, o relacionamento <<include>> indica comportamento [[opcional]], executado sob condição.', certo: 'sempre executado', explic: 'include: sempre; extend: opcional, sob condição.' },
  // Governança
  { id: 'a-gv1', topico: 'gov-cobit', texto: 'No COBIT 2019, o domínio de governança é o [[APO]].', certo: 'EDM', explic: 'EDM (Avaliar, Dirigir e Monitorar) é governança; APO, BAI, DSS e MEA são gestão.' },
  { id: 'a-gv2', topico: 'gov-itil', texto: 'Na gestão de serviços, o [[incidente]] é a causa, real ou potencial, de uma ou mais interrupções do serviço.', certo: 'problema', explic: 'Incidente: interrupção. Problema: causa de incidentes.' },
  { id: 'a-gv3', topico: 'gov-itil', texto: 'O OLA é o acordo firmado entre o provedor de serviço e o [[cliente]].', certo: 'áreas internas do próprio provedor', explic: 'SLA: com o cliente. OLA: entre áreas internas. UC: com fornecedor externo.' },
  { id: 'a-gv4', topico: 'gov-pmbok', texto: 'No gerenciamento de valor agregado, o CPI é calculado pela razão entre o valor agregado e o [[valor planejado]].', certo: 'custo real', explic: 'CPI = EV/AC. SPI = EV/PV.' },
  { id: 'a-gv5', topico: 'gov-pmbok', texto: 'As atividades do caminho crítico têm folga total igual a zero.', explic: 'Correta. O caminho crítico é o mais longo da rede.' },
  // Segurança
  { id: 'a-sg1', topico: 'seg-cripto', texto: 'Para garantir que somente o destinatário leia a mensagem, o remetente deve cifrá-la com a chave [[privada do remetente]].', certo: 'pública do destinatário', explic: 'Sigilo: pública do destinatário. Assinatura: privada do remetente.' },
  { id: 'a-sg2', topico: 'seg-cripto', texto: 'A assinatura digital garante autenticidade, integridade e [[confidencialidade]].', certo: 'não repúdio (ela não garante sigilo)', explic: 'Assinatura não dá sigilo; para isso é preciso cifrar o conteúdo.' },
  { id: 'a-sg3', topico: 'seg-cripto', texto: 'O AES é um algoritmo de criptografia [[assimétrica]].', certo: 'simétrica', explic: 'AES é simétrico. RSA e ECC são assimétricos.' },
  { id: 'a-sg4', topico: 'seg-owasp', texto: 'Na OWASP Top 10 de 2021, a primeira posição é ocupada pela [[Injeção]].', certo: 'Quebra de Controle de Acesso', explic: 'A01: Broken Access Control. Injeção é A03.' },
  { id: 'a-sg5', topico: 'seg-owasp', texto: 'A defesa mais eficaz contra SQL injection é o uso de consultas parametrizadas.', explic: 'Correta. Ocultar mensagens de erro ou usar HTTPS não impede a injeção.' },
  { id: 'a-sg6', topico: 'seg-defesa', texto: 'O backup [[incremental]] copia tudo o que mudou desde o último backup completo.', certo: 'diferencial', explic: 'Diferencial: desde o último completo. Incremental: desde o último backup de qualquer tipo.' },
  { id: 'a-sg7', topico: 'seg-defesa', texto: 'O [[IDS]] atua em linha e bloqueia automaticamente o tráfego malicioso.', certo: 'IPS', explic: 'IDS apenas detecta e alerta; IPS bloqueia.' },
  // Web
  { id: 'a-wb1', topico: 'web-rest', texto: 'O método HTTP [[POST]] é idempotente.', certo: 'PUT (POST não é)', explic: 'GET, PUT, DELETE, HEAD e OPTIONS são idempotentes; POST não.' },
  { id: 'a-wb2', topico: 'web-rest', texto: 'O código HTTP [[401]] indica que o usuário está autenticado, mas não tem permissão para o recurso.', certo: '403', explic: '401: falta autenticação. 403: autenticado sem permissão.' },
  { id: 'a-wb3', topico: 'web-rest', texto: 'Uma das restrições do estilo REST é a comunicação sem estado (stateless) entre cliente e servidor.', explic: 'Correta.' },
  // Gerais
  { id: 'a-lg1', topico: 'eti-lgpd', texto: 'Pela LGPD, o [[controlador]] é quem realiza o tratamento de dados pessoais em nome de outro.', certo: 'operador', explic: 'Controlador decide; operador trata em nome do controlador.' },
  { id: 'a-lg2', topico: 'eti-lgpd', texto: 'O consentimento é a [[única]] base legal para o tratamento de dados pessoais.', certo: 'uma das dez', explic: 'O art. 7º prevê dez bases legais.' },
  { id: 'a-lg3', topico: 'eti-lgpd', texto: 'Dado biométrico é considerado dado pessoal sensível pela LGPD.', explic: 'Correta (art. 5º, II).' },
  { id: 'a-at1', topico: 'atu-copom', texto: 'A meta de inflação é fixada pelo [[Copom]].', certo: 'Conselho Monetário Nacional', explic: 'O CMN fixa a meta de inflação; o Copom define a meta da Selic.' },
  { id: 'a-at2', topico: 'atu-sfn', texto: '[[A Comissão de Valores Mobiliários]] é o órgão normativo máximo do Sistema Financeiro Nacional.', certo: 'O Conselho Monetário Nacional', explic: 'O CMN é o órgão normativo máximo; a CVM regula o mercado de valores mobiliários.' },
  { id: 'a-pl1', topico: 'eti-pld', texto: 'A primeira fase da lavagem de dinheiro é a [[ocultação]], quando o dinheiro ilícito entra no sistema financeiro.', certo: 'colocação', explic: 'Ordem: colocação, ocultação, integração.' },
  { id: 'a-pt1', topico: 'pt-crase', texto: 'Ocorre crase obrigatória antes de [[verbos]] no infinitivo.', certo: 'nunca ocorre crase antes de verbo', explic: 'Não há crase antes de verbo.' },
  { id: 'a-pt2', topico: 'pt-concordancia', texto: 'O verbo "haver", no sentido de existir, [[concorda]] com o termo posposto: "Houveram falhas".', certo: 'é impessoal: "Houve falhas"', explic: 'Haver = existir é impessoal (singular).' },
  { id: 'a-pt3', topico: 'pt-concordancia', texto: 'Em "Vendem-se notebooks", o verbo vai ao plural porque concorda com o sujeito paciente.', explic: 'Correta: "se" apassivador.' },
  { id: 'a-rl1', topico: 'rlm-logica', texto: 'A negação de "Todo analista é programador" é "[[Nenhum]] analista é programador".', certo: 'Algum analista não é programador', explic: 'A negação de "Todo A é B" é "Algum A não é B".' },
  { id: 'a-rl2', topico: 'rlm-logica', texto: 'A proposição "Se p, então q" é equivalente a "Se não q, então não p".', explic: 'Correta: é a contrapositiva.' },
  { id: 'a-rl3', topico: 'rlm-amortizacao', texto: 'No Sistema de Amortização Constante, as [[prestações]] são iguais ao longo do financiamento.', certo: 'amortizações (as prestações caem)', explic: 'SAC: amortização constante, prestação decrescente. Price: prestação constante.' }
];

/** Divide a afirmação em fichas tocáveis; devolve também quais fichas formam o erro. */
export function fichas(texto: string): { t: string; erro: boolean }[] {
  const out: { t: string; erro: boolean }[] = [];
  const partes = texto.split(/(\[\[.*?\]\])/);
  for (const p of partes) {
    if (!p) continue;
    const erro = p.startsWith('[[');
    const limpo = erro ? p.slice(2, -2) : p;
    for (const w of limpo.split(/\s+/).filter(Boolean)) out.push({ t: w, erro });
  }
  return out;
}

export function temErro(a: Afirmacao) {
  return a.texto.includes('[[');
}
