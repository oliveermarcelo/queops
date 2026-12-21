#!/usr/bin/env python3
"""
Gera o manual de integração Quéops Pirâmides ↔ UNO ERP (PDF).

Todo endpoint, campo e código de erro citado aqui foi lido do código-fonte da
loja (server/src/routes/v1.ts, server/src/auth.ts, server/src/providers.ts,
server/src/store.ts, server/db/schema.sql). O que ainda não existe está marcado
como A CONSTRUIR, em vez de descrito como se existisse — manual que promete
endpoint inexistente custa mais caro que manual nenhum.

    python3 scripts/manual-uno.py
"""

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate, Frame, KeepTogether, NextPageTemplate, PageBreak,
    PageTemplate, Paragraph, Spacer, Table, TableStyle,
)

VERDE = colors.HexColor('#3a5634')
VERDE_ESCURO = colors.HexColor('#2a4125')
COBRE = colors.HexColor('#9c6238')
CINZA = colors.HexColor('#4b5563')
CINZA_CLARO = colors.HexColor('#f3f4f6')
BORDA = colors.HexColor('#d1d5db')
AMBAR = colors.HexColor('#92400e')
AMBAR_FUNDO = colors.HexColor('#fffbeb')

VERSAO = 'Versão 3.5 — 11 de novembro de 2026'
BASE = 'https://queopspiramides.com.br'

ss = getSampleStyleSheet()


def estilo(nome, **kw):
    base = dict(fontName='Helvetica', fontSize=9.5, leading=14, textColor=colors.HexColor('#1f2937'))
    base.update(kw)
    return ParagraphStyle(nome, **base)


P = estilo('corpo', spaceAfter=7)
P_PEQ = estilo('corpo_peq', fontSize=8.5, leading=12.5, textColor=CINZA)
H1 = estilo('h1', fontName='Helvetica-Bold', fontSize=17, leading=21, textColor=VERDE,
            spaceBefore=4, spaceAfter=10)
H2 = estilo('h2', fontName='Helvetica-Bold', fontSize=12, leading=16, textColor=VERDE_ESCURO,
            spaceBefore=12, spaceAfter=6)
H3 = estilo('h3', fontName='Helvetica-Bold', fontSize=10, leading=14, textColor=COBRE,
            spaceBefore=10, spaceAfter=4)
CODIGO = estilo('codigo', fontName='Courier', fontSize=8, leading=11.5,
                textColor=colors.HexColor('#111827'))
CELULA = estilo('celula', fontSize=8.5, leading=12)
CELULA_B = estilo('celula_b', fontName='Helvetica-Bold', fontSize=8.5, leading=12)
CELULA_COD = estilo('celula_cod', fontName='Courier', fontSize=8, leading=11)


def bloco(texto):
    """Bloco de código com fundo e borda."""
    linhas = [Paragraph(l.replace('&', '&amp;').replace('<', '&lt;').replace(' ', '&nbsp;') or '&nbsp;', CODIGO)
              for l in texto.strip('\n').split('\n')]
    t = Table([[l] for l in linhas], colWidths=[165 * mm])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 0.5, BORDA),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 1.2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 1.2),
        ('LINEBEFORE', (0, 0), (0, -1), 2.5, COBRE),
    ]))
    return t


def tabela(cabecalho, linhas, larguras, mono_cols=()):
    dados = [[Paragraph(c, ParagraphStyle('th', parent=CELULA_B, textColor=colors.white))
              for c in cabecalho]]
    for linha in linhas:
        dados.append([
            Paragraph(str(c), CELULA_COD if i in mono_cols else CELULA)
            for i, c in enumerate(linha)
        ])
    t = Table(dados, colWidths=larguras, repeatRows=1)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), VERDE),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, CINZA_CLARO]),
        ('GRID', (0, 0), (-1, -1), 0.4, BORDA),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    return t


def aviso(titulo, texto):
    """Caixa de atenção — usada para os pontos que costumam custar tempo."""
    conteudo = [
        Paragraph(f'<b>{titulo}</b>', ParagraphStyle('av_t', parent=CELULA_B, textColor=AMBAR)),
        Spacer(1, 3),
        Paragraph(texto, ParagraphStyle('av', parent=CELULA, textColor=AMBAR)),
    ]
    t = Table([[conteudo]], colWidths=[165 * mm])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), AMBAR_FUNDO),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#fcd34d')),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    return t


def endpoint(metodo, caminho, resumo, status='PRONTO'):
    cor = VERDE if status == 'PRONTO' else COBRE
    faixa = Table(
        [[Paragraph(f'<b>{metodo}</b>&nbsp;&nbsp;{caminho}',
                    ParagraphStyle('ep', parent=CELULA_COD, textColor=colors.white, fontSize=9)),
          Paragraph(status, ParagraphStyle('st', parent=CELULA_B, textColor=colors.white,
                                           alignment=2, fontSize=7.5))]],
        colWidths=[135 * mm, 30 * mm],
    )
    faixa.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), cor),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    return [Spacer(1, 8), faixa, Spacer(1, 5), Paragraph(resumo, P)]


# --------------------------------------------------------------- páginas ----

def rodape(canvas, doc):
    canvas.saveState()
    canvas.setFont('Helvetica', 7.5)
    canvas.setFillColor(CINZA)
    canvas.drawString(22 * mm, 12 * mm, 'Quéops Pirâmides ↔ UNO ERP — manual de integração')
    canvas.drawRightString(188 * mm, 12 * mm, f'{doc.page}')
    canvas.setStrokeColor(BORDA)
    canvas.setLineWidth(0.4)
    canvas.line(22 * mm, 15 * mm, 188 * mm, 15 * mm)
    canvas.restoreState()


def capa(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(VERDE)
    canvas.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    canvas.setFillColor(colors.HexColor('#f4efe7'))
    canvas.setFont('Helvetica-Bold', 30)
    canvas.drawString(22 * mm, A4[1] - 90 * mm, 'Manual de integração')
    canvas.setFont('Helvetica-Bold', 19)
    canvas.setFillColor(colors.HexColor('#e8c9a8'))
    canvas.drawString(22 * mm, A4[1] - 104 * mm, 'Quéops Pirâmides  ↔  UNO ERP')
    canvas.setStrokeColor(colors.HexColor('#9c6238'))
    canvas.setLineWidth(2)
    canvas.line(22 * mm, A4[1] - 112 * mm, 90 * mm, A4[1] - 112 * mm)
    canvas.setFont('Helvetica', 11)
    canvas.setFillColor(colors.HexColor('#dfe5db'))
    texto = [
        'Documento técnico para a equipe de desenvolvimento do UNO ERP.',
        'Descreve a API pública da loja (v1), os webhooks, o modelo de',
        'sincronização bidirecional e o que ainda precisa ser construído',
        'de cada lado.',
    ]
    y = A4[1] - 126 * mm
    for linha in texto:
        canvas.drawString(22 * mm, y, linha)
        y -= 6 * mm
    canvas.setFont('Helvetica', 9.5)
    canvas.setFillColor(colors.HexColor('#b9c4b4'))
    canvas.drawString(22 * mm, 30 * mm, VERSAO)
    canvas.drawString(22 * mm, 24 * mm, f'Ambiente de produção: {BASE}')
    canvas.restoreState()


def construir(saida='Manual-Integracao-Queops-UNO-ERP.pdf'):
    doc = BaseDocTemplate(
        saida, pagesize=A4,
        leftMargin=22 * mm, rightMargin=22 * mm, topMargin=20 * mm, bottomMargin=20 * mm,
        title='Manual de integração — Quéops Pirâmides ↔ UNO ERP',
        author='Quéops Pirâmides', subject='Integração de e-commerce com ERP',
    )
    quadro = Frame(22 * mm, 20 * mm, 165 * mm, A4[1] - 40 * mm, id='corpo')
    doc.addPageTemplates([
        PageTemplate(id='capa', frames=[quadro], onPage=capa),
        PageTemplate(id='miolo', frames=[quadro], onPage=rodape),
    ])

    s = []          # story
    add = s.append

    add(NextPageTemplate('miolo'))
    add(PageBreak())

    # ------------------------------------------------------ 1. resumo ----
    add(Paragraph('1. O que existe hoje', H1))
    add(Paragraph(
        'A loja é uma aplicação Node/Express com MySQL e expõe uma API REST versionada '
        '(<font face="Courier">/api/v1</font>) mais um mecanismo de webhooks. Leitura e <b>gravação</b> '
        'de produto já funcionam, com a trava por campo que preserva a autonomia do painel — quatro capacidades que a sincronização '
        'bidirecional exige ainda não existem, e estão listadas na seção 7 com o contrato '
        'proposto. Elas são pequenas do lado da loja; o que não dá é descobri-las no meio da '
        'implementação.', P))
    add(Spacer(1, 6))
    add(tabela(
        ['Capacidade', 'Situação', 'Onde'],
        [
            ['Ler catálogo (produtos ativos, preço, estoque, peso)', '<b>Pronto</b>', 'GET /products'],
            ['Ler pedidos com itens, valores e status', '<b>Pronto</b>', 'GET /orders'],
            ['Ler clientes com total gasto', '<b>Pronto</b>', 'GET /customers'],
            ['Atualizar estoque de um produto', '<b>Pronto</b>', 'PATCH /products/:id/stock'],
            ['Mudar status do pedido (faturado, enviado)', '<b>Pronto</b>', 'PATCH /orders/:id'],
            ['Ser avisado de pedido novo por webhook', '<b>Pronto</b>', 'order.created'],
            ['<b>Gravar produto</b> (preço, nome, peso, situação…)', '<b>Pronto</b>', 'PUT /products/:id'],
            ['<b>Criar produto</b> novo pela API', '<b>Pronto</b>', 'PUT /products/:id'],
            ['<b>Enviar até 200 produtos</b> numa chamada', '<b>Pronto</b>', 'POST /products/batch'],
            ['<b>Trava por campo</b>: o que o painel edita o ERP não sobrescreve', '<b>Pronto</b>', 'seção 6'],
            ['Buscar só o que mudou desde X (sincronização incremental)', 'A construir', 'seção 7.1'],
            ['<b>Endereço de entrega e transportadora</b> no pedido', '<b>Pronto</b>', 'GET /orders'],
            ['<b>Enviar a NF-e do pedido</b> (XML + DANFE), com o cliente baixando na conta dele',
             '<b>Pronto</b>', 'seção 4.6'],
            ['<b>Produto com variações</b> (grade) numa página só, agrupado no painel',
             '<b>Pronto</b>', 'seção 4.7'],
        ],
        [88 * mm, 27 * mm, 50 * mm],
        mono_cols=(2,),
    ))
    add(Spacer(1, 10))
    add(aviso(
        'A regra de conflito já está implementada — leia a seção 6 antes de codificar',
        '<b>O ERP é a fonte da verdade de preço e estoque</b>, e <b>o painel mantém autonomia</b>. '
        'Os dois requisitos convivem por meio da trava por campo: o que a lojista editar no painel '
        'passa a ser ignorado nos envios do ERP, e a resposta da gravação informa exatamente qual '
        'campo foi recusado (<font face="Courier">ignored</font>). O ERP precisa ler esse campo — '
        'ignorá-lo faz a integração parecer instável, com valores que "não colam".'))

    # ------------------------------------------------- 2. arquitetura ----
    add(PageBreak())
    add(Paragraph('2. Arquitetura e fluxos', H1))
    add(Paragraph(
        'A integração tem dois sentidos, e eles usam caminhos diferentes de propósito: leitura e '
        'escrita partem do UNO (que controla o próprio ciclo de sincronização), e o aviso de '
        'evento parte da loja (que sabe no instante em que o pedido nasce).', P))

    add(Paragraph('2.1 UNO → loja (a cada ciclo de sincronização)', H2))
    add(bloco("""
UNO ERP                                     Loja (queopspiramides.com.br)
   |                                             |
   |  GET  /api/v1/products                      |   catálogo completo
   |-------------------------------------------->|
   |  PATCH /api/v1/products/{id}/stock          |   estoque autoritativo
   |-------------------------------------------->|
   |  PUT  /api/v1/products/{id}                  |   preço / nome / ativo
   |-------------------------------------------->|
   |  GET  /api/v1/orders?status=paid&since=...  |   pedidos a faturar
   |-------------------------------------------->|
   |  PATCH /api/v1/orders/{id}                  |   status: shipped
   |-------------------------------------------->|
"""))
    add(Paragraph('2.2 Loja → UNO (no instante do evento)', H2))
    add(bloco("""
Loja                                        UNO ERP
   |  POST <url cadastrada no painel>            |
   |  X-Queops-Event: order.created              |
   |-------------------------------------------->|   pedido novo, já pago
   |                                             |
   |  X-Queops-Event: order.status_changed       |
   |-------------------------------------------->|   mudança de status
"""))
    add(Paragraph(
        'O webhook é o gatilho, não a fonte: o corpo enviado é enxuto (seção 5) e o UNO deve '
        'buscar o pedido completo em <font face="Courier">GET /api/v1/orders/{id}</font> antes de '
        'faturar. Esse desenho é deliberado — é o mesmo princípio que a loja aplica com o Mercado '
        'Pago, onde o aviso diz apenas "algo mudou" e o valor verdadeiro vem sempre de uma '
        'consulta autenticada.', P))

    add(Paragraph('2.3 Cadência recomendada', H2))
    add(tabela(
        ['Sincronização', 'Frequência', 'Chamada'],
        [
            ['Estoque (ERP → loja)', 'a cada 5–15 min, ou por evento de movimentação',
             'PATCH /products/:id/stock'],
            ['Preço (ERP → loja)', '1× por dia, ou quando a tabela mudar', 'PUT /products/:id · /batch'],
            ['Pedidos a faturar (loja → ERP)', 'webhook + varredura de segurança a cada 30 min',
             'GET /orders?status=paid&amp;since='],
            ['Catálogo completo', '1× por dia (conferência)', 'GET /products'],
        ],
        [46 * mm, 62 * mm, 57 * mm],
        mono_cols=(2,),
    ))
    add(Spacer(1, 8))
    add(Paragraph(
        'A varredura de segurança existe porque o webhook da loja é disparado uma única vez, sem '
        'repetição automática (seção 5.3). Um ERP que confie apenas no webhook perde o pedido cujo '
        'aviso falhou — e perder pedido pago é o pior defeito possível numa integração de ERP.', P))

    # ------------------------------------------------ 3. autenticação ----
    add(PageBreak())
    add(Paragraph('3. Autenticação', H1))
    add(Paragraph(
        'Toda chamada a <font face="Courier">/api/v1</font> exige uma chave gerada no painel da '
        'loja, em <b>Integrações → API</b>. Não há cookie nem token CSRF: é comunicação '
        'servidor-a-servidor.', P))
    add(bloco("""
Authorization: Bearer qp_live_3f8a2c...            # 8 + 40 caracteres hexadecimais
Content-Type: application/json                     # nas chamadas com corpo
"""))
    add(Paragraph('3.1 Ciclo de vida da chave', H2))
    add(tabela(
        ['Característica', 'Comportamento'],
        [
            ['Formato', 'qp_live_ + 40 hex (20 bytes aleatórios)'],
            ['Exibição', 'A chave inteira aparece <b>uma única vez</b>, na criação. Guarde no cofre do UNO.'],
            ['Armazenamento na loja', 'Somente o hash (bcrypt). O prefixo de 16 caracteres é indexado para a busca.'],
            ['Revogação', 'Imediata, pelo painel. Chamadas seguintes recebem 401.'],
            ['Auditoria', 'A loja grava <font face="Courier">last_used_at</font> a cada chamada válida.'],
            ['Escopos', 'Não há: a chave dá acesso a todos os endpoints v1. Uma chave por integração.'],
        ],
        [42 * mm, 123 * mm],
    ))
    add(Spacer(1, 8))
    add(Paragraph('3.2 Teste de credencial', H2))
    add(bloco("""
curl -s https://queopspiramides.com.br/api/v1/products \\
     -H "Authorization: Bearer qp_live_SEU_TOKEN" | head -c 300

# 200 → {"products":[{"id":"...","sku":"...","name":"...", ...}]}
# 401 → {"error":{"code":"invalid_api_key","message":"Envie uma chave válida ..."}}
"""))

    # -------------------------------------------------- 4. endpoints ----
    add(PageBreak())
    add(Paragraph('4. Endpoints disponíveis', H1))
    add(Paragraph(
        f'Base: <font face="Courier">{BASE}/api/v1</font>. Todas as respostas são JSON. '
        'Valores monetários vêm como número em reais (não centavos), com duas casas.', P))

    add(Paragraph('4.1 Categorias: código no ERP, slug na loja', H2))
    add(Paragraph(
        'Os dois sistemas identificam categoria de formas diferentes, e os dois têm razão para '
        'isso. O ERP usa <b>código</b>, porque nome muda. A loja usa <b>slug</b>, porque ele está '
        'na URL pública (<font face="Courier">/?categoria=piramides</font>) e no sitemap já '
        'entregue ao Google — trocá-lo por <font face="Courier">/?categoria=0012</font> quebraria '
        'o que está indexado, para resolver um problema que é de integração.', P))
    add(Paragraph(
        'Então os dois convivem: o ERP manda a lista dele, alguém diz na loja onde cada código '
        'entra, e a partir daí produto vai e volta por código.', P))

    for parte in endpoint('PUT', '/categories', 'Carga das categorias do ERP. Absoluta e idempotente: mande a lista inteira a cada ciclo.'):
        add(parte)
    add(bloco("""
PUT /api/v1/categories
{ "categories": [
    { "code": "0001", "name": "Pirâmides" },
    { "code": "0004", "name": "Pulseiras", "parentCode": "0003" },
    { "code": "0005", "name": "Uso Interno", "active": false } ] }

200 -> { "ok": true, "recebidas": 3, "criadas": 3, "atualizadas": 0,
         "pendentes": 3, "warnings": [],
         "message": "3 categoria(s) ainda sem destino na loja..." }
422 -> invalid_batch (sem lista) | batch_too_large (mais de 2000)
"""))
    add(Paragraph(
        'Item inválido não derruba o lote: ele vai para '
        '<font face="Courier">warnings</font> e os outros são gravados. A carga <b>não apaga</b> o '
        'que sumiu do lote — uma carga truncada por timeout apagaria categorias vivas e, com elas, '
        'a amarração feita à mão. Para aposentar uma categoria, mande '
        '<font face="Courier">active: false</font>.', P))
    add(Spacer(1, 6))
    add(aviso(
        'A amarração é MANUAL, e é ela que libera o produto na vitrine',
        'A loja não casa categoria por nome. Casar "Cristais" do ERP com "cristais" da loja parece '
        'óbvio, mas o mesmo palpite erra em "Pulseiras" quando existem duas, e o resultado é '
        'produto na seção errada da vitrine sem erro nenhum aparecer.<br/><br/>'
        'Enquanto um código estiver pendente, produto enviado com ele é <b>aceito e gravado</b> — '
        'a integração não trava —, mas fica <b>sem categoria e fora da vitrine</b>, e a resposta '
        'do PUT do produto diz isso em <font face="Courier">warnings</font>.<br/><br/>'
        '<b>Você NÃO precisa reenviar o produto depois.</b> A loja guarda qual código cada produto '
        'estava esperando; no instante em que alguém amarra, os produtos represados entram na '
        'vitrine sozinhos, e a resposta da amarração diz quantos foram '
        '(<font face="Courier">released</font>).'))

    add(Paragraph('Fluxo síncrono: uma categoria por produto', H3))
    add(Paragraph(
        'Se o ERP prefere garantir a ordem — mandar a categoria do produto imediatamente antes do '
        'produto, e guardar no banco dele que aquela categoria já foi integrada —, use o PUT de '
        'categoria única abaixo. É o mesmo efeito da carga em lote, para um item.', P))

    for parte in endpoint('PUT', '/categories/{code}', 'Uma categoria só. Para mandar a categoria logo antes do produto.'):
        add(parte)
    add(bloco("""
PUT /api/v1/categories/0004
{ "name": "Pulseiras", "parentCode": "0003" }

200 -> { "ok": true, "code": "0004", "name": "Pulseiras",
         "created": true,
         "linked": false,              // <- é ISTO que o cache deve guardar
         "category": null, "subcategory": null,
         "message": "Categoria registrada, mas ainda SEM destino na loja..." }
422 -> invalid_category   // sem "name"
"""))
    add(Spacer(1, 6))
    add(aviso(
        'Guarde "linked", não o 200',
        'O 200 aqui significa "a loja registrou a categoria" — <b>não</b> significa "o produto vai '
        'aparecer na loja". Entre uma coisa e outra existe uma decisão humana: alguém precisa dizer '
        'em que categoria da vitrine aquele código entra.<br/><br/>'
        'Um ERP que grave "categoria 0004 integrada" ao ver o 200 e nunca mais toque no assunto vai '
        'concluir que está tudo certo enquanto os produtos dela estão fora da vitrine. Guardando '
        '<font face="Courier">linked</font>, o próprio ERP sabe quais códigos ainda dependem da '
        'loja e pode reconsultar de vez em quando com o GET abaixo.<br/><br/>'
        'Vale dizer: mesmo no pior caso, nada se perde. Os produtos entram sozinhos na hora da '
        'amarração, sem reenvio.'))
    add(Spacer(1, 6))
    add(Paragraph(
        '<b>Modo espelho.</b> A loja pode, a pedido do dono, substituir a taxonomia dela por uma '
        'cópia exata da do ERP — cada categoria vira uma categoria da loja, cada filha vira '
        'subcategoria, e todos os códigos ficam amarrados de uma vez. Quando isso é feito, '
        '<font face="Courier">linked</font> passa a ser verdadeiro para tudo e não sobra pendência. '
        'Não muda nada no que o ERP envia: continua sendo '
        '<font face="Courier">categoryCode</font> no produto.', P))

    add(Paragraph('Código que nunca veio como categoria', H3))
    add(Paragraph(
        'Existe um caso que não é "pendente de amarração" e que, por um tempo, ficou sem saída: '
        'o produto chega com um <font face="Courier">categoryCode</font> que <b>nunca</b> foi '
        'enviado em nenhuma carga de categorias. A loja não consegue amarrar um código que não '
        'conhece, e o produto fica fora da vitrine sem que exista nada na tela para amarrar.', P))
    add(Spacer(1, 4))
    add(aviso(
        'Como reconhecer isso do lado de vocês',
        'A resposta do PUT do produto distingue os dois casos em '
        '<font face="Courier">warnings</font>, e a diferença importa:<br/><br/>'
        '• <i>"…ainda não está amarrado a uma categoria da loja"</i> → o código existe aqui, falta '
        'a decisão humana. Nada a fazer do lado de vocês.<br/>'
        '• <i>"…não veio em nenhuma carga de categorias"</i> → <b>o cadastro de categorias do ERP '
        'está incompleto</b> para aquele código. Mande '
        '<font face="Courier">PUT /api/v1/categories/{code}</font> e o produto entra sozinho.'))
    add(Spacer(1, 6))
    add(Paragraph(
        'A loja passou a ter uma saída própria para não ficar refém disso: em Painel → Categorias '
        'do ERP, o dono vê a lista dos produtos parados <b>agrupada pelo motivo</b> e pode '
        '<b>registrar o código órfão</b> à mão, dando a ele um destino na vitrine. Esse registro é '
        'um provisório declarado: ele nasce com o próprio código como nome, e no instante em que a '
        'carga de categorias de vocês chegar, o nome é corrigido e <b>a amarração é preservada</b> '
        '— a carga nunca toca na amarração. Não é motivo para deixar de mandar a categoria.', P))
    add(Spacer(1, 6))
    add(Paragraph(
        'Uma consequência prática para quem lê <font face="Courier">productsWaiting</font>: o dono '
        'da loja também pode atribuir categoria a vários produtos de uma vez pelo painel. Quando '
        'isso acontece, eles deixam de estar esperando e o contador cai <b>sem</b> que nenhuma '
        'amarração de código tenha sido feita. O número continua respondendo a pergunta certa — '
        '"quantos produtos ainda dependem deste código" —, só não serve como registro histórico.', P))

    for parte in endpoint('GET', '/categories/{code}', 'O estado de um código só — consulta barata para conferir o cache.'):
        add(parte)
    add(bloco("""
200 -> { "code": "0004", "name": "Pulseiras", "parentCode": "0003",
         "active": true, "linked": true,
         "category": "acessorios", "subcategory": "pulseiras",
         "productsWaiting": 0 }      // produtos parados esperando este código
404 -> not_found   // código que a loja nunca recebeu
"""))

    for parte in endpoint('GET', '/categories', 'A árvore da loja com os códigos amarrados, mais a lista do ERP com o estado de cada um.'):
        add(parte)
    add(bloco("""
200 -> {
  "categories": [                        // a árvore da LOJA
    { "id": "acessorios", "name": "Acessórios", "erpCode": "0003",
      "subcategories": [
        { "id": "pulseiras", "name": "Pulseiras", "erpCode": "0004" } ] } ],
  "erpCategories": [                     // o que o ERP mandou
    { "code": "0004", "name": "Pulseiras", "parentCode": "0003",
      "active": true, "category": "acessorios",
      "subcategory": "pulseiras", "linked": true } ],
  "pending": 2,                          // ativas ainda sem destino
  "productsWithoutCategory": 7           // produtos parados por isso
}
"""))

    for parte in endpoint('PUT', '/categories/{code}/link', 'Amarra pela API, para quem já tem a correspondência pronta e não quer clicar.'):
        add(parte)
    add(bloco("""
PUT /api/v1/categories/0004/link
{ "category": "acessorios", "subcategory": "pulseiras" }

200 -> { "ok": true, "released": 12 }   // produtos que entraram na vitrine agora
422 -> invalid_link   // slug inexistente, ou subcategoria que não é dessa categoria
"""))
    add(Paragraph(
        '<font face="Courier">{"category": null}</font> desamarra. Esta rota existe por '
        'conveniência; <b>o ciclo de sincronização não deve chamá-la</b> — se o ERP amarrasse '
        'sozinho, a decisão manual perderia o sentido.', P))

    add(PageBreak())
    add(Paragraph('4.2 Produtos', H2))

    for parte in endpoint('GET', '/products', 'Catálogo completo, <b>apenas produtos ativos</b>, ordenados por posição e nome. Sem paginação: hoje devolve tudo numa resposta só.'):
        add(parte)
    add(bloco("""
{
  "products": [
    {
      "id": "piramide-cobre-15cm-1001",     // chave natural, usada em todos os endpoints
      "sku": "PIR-CO-15",                   // código interno; pode casar com o do ERP
      "name": "Pirâmide de Cobre 15cm",
      "category": "piramides",              // slug da loja (está na URL pública)
      "categoryCode": "0001",               // código no ERP, ou null se não amarrado
      "subcategory": "cobre",               // opcional
      "categoryLabel": "Pirâmides",
      "description": "texto curto",
      "longDescription": "texto completo",  // opcional
      "price": 189.9,
      "oldPrice": 219.9,                    // opcional (preço "de")
      "stock": 12,                          // número; aceita fração (12.5)
      "image": "https://erp.uno/fotos/8821.jpg",  // ENDEREÇO; a loja baixa (4.2.1)
      "weight": 1.2,                        // número, em QUILOS
      "weightLabel": "Base 15cm · cobre",   // só texto de vitrine; não é peso
      "productionDays": 12,                 // opcional; só aparece quando > 0
      "height": 11,                         // caixa de envio, em CM; opcionais,
      "width": 47.5,                        //   só aparecem quando informados
      "length": 90,
      "tag": "mais vendido",                // opcional
      "highlight": true,                    // opcional
      "active": true,
      "pendingReview": false,               // retido p/ conferencia? (secao 4.7)
      "groupCode": null,                    // grupo de variacoes, ou null
      "groupName": null,
      "options": []                         // [{name,value,position}] se agrupado
    }
  ]
}
"""))
    add(Paragraph(
        'Os quatro últimos campos são <b>somente leitura</b> e entraram na 3.3 — '
        '<font face="Courier">pendingReview</font>, <font face="Courier">groupCode</font>, '
        '<font face="Courier">groupName</font> e <font face="Courier">options</font>. Eles contam '
        'o que a loja fez com o produto depois que ele chegou: se está retido para conferência e '
        'se pertence a um grupo de variações. Mandá-los numa gravação não tem efeito. A seção 4.7 '
        'explica os dois assuntos.', P))
    add(Paragraph(
        '<b>productionDays</b> é o prazo de fabricação, em <b>dias úteis inteiros</b> (0 a 365), '
        'para peça produzida depois da venda. A loja soma esse número ao prazo do frete em tudo '
        'que o cliente lê. Aceito em <font face="Courier">PUT /products/{id}</font> e em '
        '<font face="Courier">POST /products/batch</font>; na leitura, só aparece quando é maior '
        'que zero. Fração é arredondada para cima, com aviso em '
        '<font face="Courier">warnings</font>; acima de 365 é recusado. Para pronta entrega, '
        'envie 0 ou não envie. Respeita a trava de campo como os demais.', P))
    add(Paragraph(
        '<b>height, width e length</b> são as medidas da <b>caixa de envio</b> (a embalagem, '
        'não a peça), em <b>centímetros</b>, com até duas casas decimais. Aceitos em '
        '<font face="Courier">PUT /products/{id}</font> e em '
        '<font face="Courier">POST /products/batch</font>; na leitura, cada um só aparece quando '
        'é maior que zero. Vazio, nulo ou 0 significam "não informada". Respeitam a trava de '
        'campo. <b>A loja avisa em <font face="Courier">warnings</font>, sem recusar,</b> quando '
        'a medida passa de 300 cm ou é menor que 1 cm — o segundo caso é quase sempre metro '
        'enviado no lugar de centímetro, e o aviso traz a conta feita. Acima de 1.000 cm, ou '
        'negativa, a medida é recusada com 422. <b>Nesta versão as medidas são só guardadas:</b> '
        'a cotação de frete continua usando o peso e as medidas mínimas de postagem, até a '
        'validação da amostra combinada.', P))
    add(Paragraph(
        '<b>Venda sob encomenda.</b> A loja tem uma chave (Painel → Configurações) que muda o '
        'papel de <font face="Courier">productionDays</font>. Desligada (padrão): produto sem '
        'saldo fica indisponível, e o prazo de fabricação é somado à entrega sempre. Ligada: '
        'produto <b>com</b> <font face="Courier">productionDays</font> continua à venda sem '
        'saldo; se a quantidade do pedido cabe no saldo, sai como pronta entrega, sem o prazo; '
        'se passa do saldo, o pedido <b>inteiro</b> leva o prazo de fabricação. Consequências '
        'para o ERP: (1) <font face="Courier">stock</font> precisa ser o saldo de peças '
        'realmente prontas; (2) pode chegar pedido com quantidade maior que o saldo — a loja '
        'baixa o estoque até zero, nunca abaixo, e o saldo seguinte continua sendo o que o ERP '
        'enviar; (3) o pedido informa o prazo que valeu em '
        '<font face="Courier">productionDays</font>: zero quando saiu do estoque.', P))
    add(Spacer(1, 6))
    add(aviso(
        'MUDOU NA 2.3: weight é número em quilos, e stock aceita fração',
        'Até a versão 2.2, <font face="Courier">weight</font> era texto livre ("1,2 kg") e '
        '<font face="Courier">stock</font> recusava decimais. Os dois estavam errados, e a mudança '
        '<b>quebra quem lia weight como string</b>.<br/><br/>'
        '<b>weight</b> agora é número, em <b>QUILOS</b> — 0.2 são duzentos gramas. Enviar gramas '
        'por engano multiplica o frete por mil; a loja não recusa (peça de 150 kg existe), mas '
        'devolve aviso em <font face="Courier">warnings</font> com a conta feita. Texto com unidade '
        '("0,2kg") ainda é aceito, convertido e avisado — não conte com isso para sempre.<br/><br/>'
        '<b>weightLabel</b> é o antigo conteúdo de texto: medida da peça, exibida na vitrine. Não '
        'entra em cálculo nenhum. O ERP pode ignorá-lo.<br/><br/>'
        '<b>stock</b> aceita decimal, até 3 casas. Antes, 7,5 era recusado com 422; agora atravessa '
        'inteiro nos dois sentidos. Acima de 3 casas, arredonda e avisa.'))
    add(Spacer(1, 6))
    add(Paragraph('4.2.1 Fotos: mande o endereço, a loja baixa o arquivo', H2))
    add(Paragraph(
        'Até a 3.4 este manual dizia que <font face="Courier">image</font> era da loja e que o ERP '
        '<b>não devia enviar</b>. <b>Mudou.</b> O UNO tem as fotos dos produtos, e passar cada uma '
        'à mão pelo painel não é trabalho que alguém termine: são mais de mil produtos.', P))
    add(Paragraph(
        'Agora o ERP manda <font face="Courier">image</font> com o <b>endereço público</b> da foto, '
        'no mesmo envio do produto, e a loja <b>baixa o arquivo</b> e passa a servi-lo do próprio '
        'domínio. Não é preciso nenhum segundo passo: o produto chega com imagem.', P))
    add(Spacer(1, 6))
    add(aviso(
        'A loja BAIXA, não aponta',
        'A diferença importa. Guardar o endereço deixaria a vitrine refém do servidor do UNO: uma '
        'manutenção do lado de lá e a loja fica sem foto. Baixando, o arquivo vira da loja — mesmo '
        'cache, mesmo domínio, e sobrevive a qualquer coisa.<br/><br/>'
        '<b>O endereço precisa ser alcançável da internet.</b> A loja roda em hospedagem externa e '
        'não enxerga a rede interna do cliente: <font face="Courier">http://192.168.0.10/fotos/...</font> '
        'é recusado, e com razão — um servidor que busca qualquer endereço que lhe mandam é uma '
        'porta para a rede interna.<br/><br/>'
        '<b>O mesmo endereço não é baixado duas vezes.</b> A loja guarda de onde a foto veio; no '
        'ciclo seguinte, se o endereço for o mesmo, ela devolve '
        '<font face="Courier">ignored: [{field: "image", reason: "unchanged"}]</font> e não pede '
        'nada. Mil e quatrocentos produtos não viram mil e quatrocentos downloads por ciclo. Para '
        'trocar a foto, mande um endereço diferente.<br/><br/>'
        '<b>Falhar na foto não derruba o produto.</b> Endereço fora do ar, resposta que não é '
        'imagem ou arquivo acima de 3 MB devolvem 200 com o motivo em '
        '<font face="Courier">warnings</font>, e o resto do produto é gravado. A foto que já estava '
        'lá não é apagada.<br/><br/>'
        '<b>A escolha do painel vence.</b> Se a lojista trocar a foto pelo painel, o campo fica '
        'travado e o ERP recebe <font face="Courier">ignored: [{field: "image", reason: '
        '"locked_in_panel"}]</font>. É a mesma regra dos outros campos.'))
    add(Spacer(1, 6))
    add(Paragraph(
        'Quando o UNO não tiver como publicar um endereço, existe o caminho inverso — mandar o '
        'arquivo: <font face="Courier">POST /api/v1/products/{id}/imagem</font> com '
        '<font face="Courier">{"dataUrl": "data:image/jpeg;base64,..."}</font>. Mesma chave de API. '
        'Com <font face="Courier">?galeria=1</font> a foto entra na galeria em vez de virar capa.', P))
    add(Spacer(1, 6))
    add(aviso(
        'Sem peso, o frete é cotado com 500 g por item',
        'Peso ausente ou zero não dá erro: a cotação usa 500 g. Isso mantém a loja vendendo quando '
        'falta cadastro, e é a razão de o campo não ser obrigatório — mas para uma peça de 3 kg o '
        'frete cobrado do cliente sai bem abaixo do custo, e a diferença sai do bolso da loja sem '
        'aparecer em relatório nenhum. <b>Se o UNO é a fonte do peso, mandar peso é o que evita '
        'esse prejuízo.</b>'))

    for parte in endpoint('GET', '/products/{id}', 'Um produto. Diferente da listagem, este endpoint devolve o produto <b>mesmo inativo</b> — útil para o ERP conferir um item que saiu da vitrine.'):
        add(parte)
    add(bloco("""
200 → { "product": { ...mesmos campos da listagem... } }
404 → { "error": { "code": "not_found", "message": "Produto não encontrado." } }
"""))

    add(PageBreak())
    for parte in endpoint('PUT', '/products/{id}', 'Grava o produto: cria se não existir, atualiza se existir. <b>Aceita o mesmo formato da leitura</b> — o ERP pode ler um item, mudar um campo e devolver o objeto inteiro.'):
        add(parte)
    add(Paragraph(
        'Só os campos presentes no corpo são tocados. Mandar '
        '<font face="Courier">{"price": 199.9}</font> muda o preço e não zera o resto, o que '
        'permite ao ERP enviar apenas aquilo que ele controla.', P))
    add(bloco("""
PUT /api/v1/products/piramide-cobre-15cm-1001
{ "sku": "PIR-CO-15", "name": "Pirâmide de Cobre 15cm", "price": 199.9,
  "oldPrice": 229.9, "stock": 12.5, "weight": 1.2,
  "categoryCode": "0001", "active": true }

200 (ou 201 quando cria) →
{ "id": "piramide-cobre-15cm-1001",
  "ok": true,
  "criado": false,
  "applied": ["sku","name","price","oldPrice","stock","weight","category",...],
  "ignored": [ { "field": "price", "reason": "locked_in_panel" } ],
  "warnings": [ "campo \\"preco\\" não é gravável e foi ignorado" ] }
"""))
    add(Spacer(1, 4))
    add(tabela(
        ['Campo da resposta', 'O que significa e o que fazer'],
        [
            ['applied', 'Campos gravados. Confira aqui, não no código HTTP.'],
            ['ignored', 'Campos recusados por trava do painel (seção 6). Registre a divergência; '
                        'reenviar não resolve.'],
            ['warnings', 'Gravou, mas algo merece atenção: campo com nome errado, peso não '
                         'reconhecido, categoria inexistente. <b>Trate como erro no seu lado</b> — '
                         'cada aviso aqui é um dado que não chegou como você esperava.'],
            ['criado', 'true quando o produto não existia. Útil para conciliar cadastro.'],
        ],
        [30 * mm, 135 * mm],
        mono_cols=(0,),
    ))
    add(Spacer(1, 6))
    add(aviso(
        'Campo com nome errado não dá erro — dá aviso',
        'Enviar <font face="Courier">"preco"</font> em vez de <font face="Courier">"price"</font> '
        'devolve <b>200</b> com o aviso "campo não é gravável e foi ignorado", e o preço não muda. '
        'Foi uma escolha: recusar a requisição inteira por um campo extra quebraria integrações a '
        'cada campo novo que o ERP passasse a enviar. Em troca, <b>o ERP precisa ler '
        '<font face="Courier">warnings</font></b> — senão um erro de digitação vira preço '
        'desatualizado que ninguém percebe.'))

    add(PageBreak())
    for parte in endpoint('POST', '/products/batch', 'Até 200 produtos numa chamada. Um item inválido não derruba os outros.'):
        add(parte)
    add(bloco("""
POST /api/v1/products/batch
{ "products": [ { "id": "...", "name": "...", "price": 25, "stock": 4.5 },
                { "id": "...", "price": 30 } ] }

200 → { "total": 2, "gravados": 2, "falhas": 0,
        "results": [ { "id": "...", "ok": true,  "applied": [...] },
                     { "id": "...", "ok": false, "error": { "code": "invalid_field",
                                                            "message": "..." } } ] }
422 → batch_too_large (mais de 200) · invalid_batch (lista ausente ou vazia)
"""))
    add(Paragraph(
        'A resposta é sempre 200 quando o lote foi entendido, mesmo com item recusado — '
        '<font face="Courier">falhas</font> e o <font face="Courier">results</font> de cada item '
        'contam o que aconteceu. Abortar o lote inteiro por causa de um produto faria o ERP '
        'reenviar 199 gravações que já tinham dado certo, e a repetição esconderia qual era o item '
        'ruim. Para 1.400 itens: 7 chamadas.', P))

    add(PageBreak())
    for parte in endpoint('PATCH', '/products/{id}/stock', 'Atalho para sincronizar só o estoque. Passa pela mesma regra de travas.'):
        add(parte)
    add(bloco("""
PATCH /api/v1/products/piramide-cobre-15cm-1001/stock
{ "stock": 7 }

200 → { "ok": true, "id": "piramide-cobre-15cm-1001", "stock": 7.5 }
422 → { "error": { "code": "invalid_stock", ... } }   // negativo ou não numérico
404 → { "error": { "code": "not_found", ... } }
"""))
    add(bloco("""
PATCH /api/v1/products/piramide-cobre-15cm-1001/stock
{ "stock": 7.5 }

200 → { "ok": true, "id": "...", "stock": 7.5, "applied": ["stock"],
        "ignored": [], "warnings": [] }
404 → not_found      # este endpoint NÃO cria produto; use PUT para isso
"""))
    add(Paragraph(
        'O valor é absoluto, não incremental: mande o saldo, nunca a variação. Isso torna a chamada '
        'idempotente por natureza — repetir a mesma requisição não muda o resultado, o que importa '
        'quando a rede cai no meio de um ciclo. Se o estoque estiver travado no painel, vem em '
        '<font face="Courier">ignored</font> e o saldo não muda.', P))

    for parte in endpoint('GET', '/orders', 'Pedidos, do mais recente para o mais antigo, com os itens embutidos.'):
        add(parte)
    add(tabela(
        ['Parâmetro', 'Valores', 'Observação'],
        [
            ['status', 'pending · paid · shipped · delivered · canceled',
             'Valor fora da lista é ignorado (não dá erro)'],
            ['since', 'data ISO 8601 — ex.: 2026-08-01T00:00:00Z',
             'Compara com a CRIAÇÃO. Use na carga inicial'],
            ['updatedSince', 'data ISO 8601',
             'Compara com a ATUALIZAÇÃO. Use na varredura periódica'],
        ],
        [26 * mm, 74 * mm, 65 * mm],
        mono_cols=(0,),
    ))
    add(Spacer(1, 6))
    add(aviso(
        'Na varredura de segurança, use updatedSince — não since',
        'A varredura que cobre webhook perdido (seção 3) precisa encontrar o pedido que '
        '<b>mudou</b>, e não o que <b>nasceu</b>. Com '
        '<font face="Courier">since</font>, um pedido criado ontem e pago hoje nunca reaparece: a '
        'criação continua sendo ontem. O pedido pago ficaria parado sem ninguém perceber — que é o '
        'pior defeito possível numa integração de pedido. '
        '<font face="Courier">updatedSince</font> resolve isso, e a resposta vem ordenada pela '
        'atualização para que a paginação acompanhe o filtro.'))
    add(Spacer(1, 6))
    add(bloco("""
GET /api/v1/orders?status=paid&updatedSince=2026-08-01T00:00:00Z

{
  "orders": [
    {
      "id": "QP-000142",                    // número do pedido na loja
      "createdAt": "2026-08-30T18:22:41.000Z",
      "updatedAt": "2026-08-30T19:05:12.000Z",  // filtro da varredura
      "customerId": "42",                   // cliente na loja, ou null
      "customerName": "Maria Oliveira",
      "customerEmail": "maria@exemplo.com",
      "customerPhone": "(11) 98888-7777",
      "customerDocument": "12345678909",    // SÓ DÍGITOS, ou null
      "customerDocumentType": "cpf",        // "cpf" | "cnpj" | null
      "customerCpf": "123.456.789-09",      // legado: como foi digitado
      "customerNote": "Entregar após as 18h",   // ou null
      "items": [
        { "productId": "piramide-cobre-15cm-1001",
          "sku": "1001",                    // é por aqui que o ERP casa
          "name": "Pirâmide de Cobre 15cm", // nome no momento da venda
          "quantity": 2,                    // aceita fração (peso, metro)
          "unitPrice": 189.9,               // preço no momento da venda
          "discount": 0,
          "totalPrice": 379.8 }
      ],
      "subtotal": 379.8,
      "shipping": 26.63,                    // frete COBRADO do cliente
      "shippingCostOwner": 26.63,           // custo assumido pela loja
      "discount": 18.99,                    // total, soma dos dois abaixo
      "discountCoupon": 18.99,
      "discountPayment": 0,
      "total": 387.44,
      "currency": "BRL",
      "couponCode": "BEMVINDO10",           // ou null
      "status": "paid",                     // esteira, como sempre
      "paymentStatus": "paid",              // pending|paid|refused|refunded
      "fulfillmentStatus": "unpacked",      // unpacked|shipped|delivered
      "cancelReason": null,
      "canceledBy": null,                   // customer|store|gateway|erp
      "payment": "pix",                     // "pix" | "card"
      "paymentDetails": {
        "method": "pix",
        "brand": null,                      // bandeira, quando cartão
        "installments": 1,
        "paidAmount": 387.44,               // null enquanto não pago
        "gateway": "mercadopago",
        "transactionId": "1234567890",
        "paidAt": "2026-08-30T19:05:12.000Z",
        "detail": null                      // motivo da recusa, quando houve
      },
      "paidAt": "2026-08-30T19:05:12.000Z",
      "shippedAt": null,
      "deliveredAt": null,
      "canceledAt": null,
      "channel": "site",
      "shippingAddress": {                  // para nota fiscal e etiqueta
        "cep": "44823-478", "street": "Rua das Flores", "number": "250",
        "complement": "Apto 42", "neighborhood": "Centro",
        "city": "Jacobina", "state": "BA",
        "recipientName": "Maria Oliveira",  // entrega para terceiro
        "phone": "(11) 98888-7777",
        "country": "BR",
        "cityIbgeCode": null                // a loja não coleta
      },
      "billingAddress": null,               // null = igual ao de entrega
      "shippingService": "Jadlog · .Package — até 5 dias úteis",
      "shippingCarrier": "Jadlog",          // case a transportadora POR AQUI
      "shippingServiceCode": "2",
      "shippingServiceName": "Jadlog · .Package",
      "shippingMinDays": 5,
      "shippingMaxDays": 5,
      "deliveryEta": "2026-09-08",          // ou null
      "trackingCode": null,                 // null quando ainda não há
      "trackingStatus": null,
      "trackingUrl": null
    }
  ]
}
"""))
    add(Spacer(1, 6))
    add(aviso(
        'Limite de 200 pedidos e ausência de paginação',
        'A resposta é cortada em <b>200 pedidos</b>, sem cursor. Enquanto o volume diário estiver '
        'abaixo disso, sincronizar com <font face="Courier">since</font> a cada 30 minutos resolve. '
        'Acima disso, um ciclo pode perder pedido em silêncio — a seção 7.2 propõe a paginação.'))
    add(Spacer(1, 6))
    add(aviso(
        'MUDANÇA DE CONTRATO: campos vazios agora são null',
        '<font face="Courier">trackingCode</font>, '
        '<font face="Courier">trackingStatus</font> e '
        '<font face="Courier">customerNote</font> saíam como '
        '<font face="Courier">""</font> quando não havia valor. Agora saem como '
        '<font face="Courier">null</font>, para que a pergunta seja "existe?" e não "está em '
        'branco?". <b>Quem já consome estes campos precisa ajustar a leitura.</b> '
        '<font face="Courier">customerCpf</font> foi mantido como estava — continua vindo com '
        'máscara, e <font face="Courier">""</font> quando ausente — justamente para não quebrar '
        'quem já o lê; para faturar, use '
        '<font face="Courier">customerDocument</font>, que traz só dígitos.'))
    add(Spacer(1, 6))
    add(aviso(
        'Quando shippingCarrier vem null — e o que fazer',
        'A transportadora sai da <b>cotação</b>. Com Correios ou Melhor Envio ligados na loja, '
        '<font face="Courier">shippingCarrier</font>, '
        '<font face="Courier">shippingServiceCode</font> e '
        '<font face="Courier">shippingServiceName</font> vêm preenchidos com o que foi cotado. '
        'Quando a loja cobra frete pela <b>tabela dela</b> (preço por estado ou faixa de CEP), não '
        'houve cotação e não existe transportadora a declarar — a lojista pode informar uma '
        'transportadora padrão em Painel → Frete &amp; Entrega, e se não informar os campos vêm '
        '<font face="Courier">null</font>. <b>Null aqui significa "a loja não sabe", e não "a loja '
        'esqueceu": use o padrão do ERP.</b> Não derive a transportadora do texto de '
        '<font face="Courier">shippingService</font> — ele é rótulo de vitrine e muda sem aviso.'))
    add(Spacer(1, 6))
    add(aviso(
        'Por que paymentStatus existe, se já há status',
        '<font face="Courier">status</font> é uma esteira linear: quando o pedido avança para '
        '<font face="Courier">shipped</font>, a informação "foi pago" <b>desaparece</b> do campo, e '
        'não há como reconstruí-la. <font face="Courier">paymentStatus</font> e '
        '<font face="Courier">fulfillmentStatus</font> são os dois eixos separados; '
        '<font face="Courier">status</font> continua existindo, com o mesmo significado de sempre. '
        'E <font face="Courier">cancelReason</font> distingue pagamento recusado de desistência do '
        'cliente — no ERP, lançamentos diferentes.'))
    add(Spacer(1, 6))
    add(aviso(
        'O endereço é "shippingAddress", e não "shipping"',
        'A versão 2.0 deste manual propunha o objeto sob o nome '
        '<font face="Courier">shipping</font>. Ele foi implementado como '
        '<font face="Courier">shippingAddress</font> por um motivo: '
        '<font face="Courier">shipping</font> já existe nesta resposta como o <b>valor</b> do frete '
        '(número), e trocar o tipo de um campo publicado quebraria quem já consome a API. '
        'Um campo novo custa uma linha de documentação; um campo que muda de número para objeto '
        'custa uma integração parada.'))

    add(PageBreak())
    for parte in endpoint('GET', '/orders/{id}', 'Um pedido com seus itens. É a chamada que o UNO deve fazer ao receber um webhook.'):
        add(parte)
    add(bloco("""
200 → { "order": { ...mesma estrutura da listagem... } }
404 → { "error": { "code": "not_found", "message": "Pedido não encontrado." } }
"""))

    for parte in endpoint('PATCH', '/orders/{id}', 'Muda o status do pedido. É por aqui que o ERP confirma faturamento e expedição.'):
        add(parte)
    add(bloco("""
PATCH /api/v1/orders/QP-000142
{ "status": "shipped" }

# Ao cancelar, mande TAMBÉM o motivo — o ERP usa para separar
# desistência do cliente de pagamento recusado:
PATCH /api/v1/orders/QP-000142
{ "status": "canceled", "cancelReason": "Produto sem estoque" }

200 → { "ok": true }
422 → { "error": { "code": "invalid_status", "message": "Status inválido." } }
404 → { "error": { "code": "not_found", ... } }
"""))
    add(Paragraph(
        'Esta chamada <b>dispara o webhook</b> <font face="Courier">order.status_changed</font> para '
        'todas as URLs cadastradas. Se o próprio UNO estiver inscrito nesse evento, ele receberá o '
        'aviso da mudança que ele mesmo fez — trate como eco e ignore, ou o ciclo se realimenta.', P))
    add(Spacer(1, 6))
    add(tabela(
        ['Status', 'Significado na loja', 'Efeito'],
        [
            ['pending', 'Pedido criado; pagamento não confirmado (Pix emitido, cartão em análise)',
             'Estoque já reservado'],
            ['paid', 'Pagamento confirmado pelo provedor', 'Liberado para faturar'],
            ['shipped', 'Despachado', 'Nenhum'],
            ['delivered', 'Entregue', 'Nenhum'],
            ['canceled', 'Cancelado ou pagamento recusado', 'Estoque devolvido (uma única vez)'],
        ],
        [24 * mm, 95 * mm, 46 * mm],
        mono_cols=(0,),
    ))
    add(Spacer(1, 8))
    add(aviso(
        'Não use PATCH para cancelar pedido pago',
        'Mudar o status para <font face="Courier">canceled</font> por esta rota <b>não</b> devolve '
        'estoque nem estorna cobrança — ela só grava o status. O cancelamento com devolução de '
        'estoque acontece no fluxo de pagamento da loja. Cancelamento originado no ERP deve, por '
        'ora, ser combinado por fora; a seção 7.3 propõe o endpoint que faz a coisa completa.'))

    for parte in endpoint('GET', '/customers', 'Clientes com contagem de pedidos e total gasto. Limite de 500, sem paginação.'):
        add(parte)
    add(bloco("""
{
  "customers": [
    { "id": "42", "name": "Maria Oliveira", "email": "maria@exemplo.com",
      "phone": "(11) 98888-7777", "ordersCount": 3, "totalSpent": 1204.7,
      "createdAt": "2026-05-11T14:02:00.000Z" }
  ]
}
"""))
    add(Paragraph(
        '<font face="Courier">totalSpent</font> soma os pedidos não cancelados.', P))
    add(Spacer(1, 4))
    add(aviso(
        'CPF: liberado no pedido, não nesta listagem',
        'A partir da versão 2.2 o CPF do comprador sai em '
        '<font face="Courier">customerCpf</font> no <b>pedido</b> (seção 4.5), liberado a pedido do '
        'dono da loja para o UNO emitir NF-e ao consumidor. Aqui em '
        '<font face="Courier">/customers</font> ele <b>não</b> sai: nota se emite contra a venda, '
        'não contra o cadastro. Vem vazio (<font face="Courier">""</font>) quando o comprador não '
        'informou — nesse caso a nota é sem identificação do destinatário, e o UNO não deve tratar '
        'a ausência como erro de integração. <b>Consequência prática:</b> a chave da API v1 agora '
        'dá acesso a CPF de cliente. Quem tem a chave tem os CPFs — ela pertence ao cofre de '
        'credenciais do UNO, não a arquivo de configuração compartilhado nem a repositório, e o '
        'corpo destas respostas não deve ir para log.'))

    # ----------------------------------------------- 4.6 notas fiscais ----
    add(PageBreak())
    add(Paragraph('4.6 Notas fiscais (NF-e)', H2))
    add(Paragraph(
        'O UNO emite a nota no faturamento e envia para a loja o <b>XML processado</b> e o '
        '<b>DANFE</b> de cada nota, amarrados ao pedido. Um pedido pode ter <b>várias</b> notas — '
        'faturamento parcial é o caso normal de quem tem estoque em mais de um lugar. O comprador '
        'passa a ver "Baixar nota fiscal" no pedido dele, e a lojista, no painel.', P))
    add(Spacer(1, 4))
    add(aviso(
        'Esta é a única rota da API que NÃO fala JSON',
        'O envio é <font face="Courier">multipart/form-data</font>, com os binários como arquivos e '
        'não em base64: são até 3 MB somados, e base64 incharia 33% para depois obrigar os dois '
        'lados a montar a string inteira na memória. Todo o restante da v1 continua JSON.'))

    for parte in endpoint('POST', '/orders/{id}/invoices',
                          'Sobe uma nota fiscal do pedido. Idempotente pela chave de acesso.'):
        add(parte)
    add(tabela(
        ['Campo', 'Tipo', 'Regra'],
        [
            ['key', 'texto, 44 dígitos', 'Chave de acesso da NF-e. É o identificador único da nota'],
            ['number', 'inteiro', 'Número da nota'],
            ['series', 'inteiro', 'Série'],
            ['issuedAt', 'ISO 8601 <b>com fuso</b>', 'Data/hora da autorização na SEFAZ'],
            ['totalAmount', 'decimal em texto', 'Valor total. Guardado como decimal exato, nunca float'],
            ['xml', 'arquivo', 'XML processado, máximo de 1 MB'],
            ['pdf', 'arquivo', 'DANFE, máximo de 2 MB'],
        ],
        [24 * mm, 33 * mm, 108 * mm],
        mono_cols=(0,),
    ))
    add(Spacer(1, 6))
    add(bloco("""
POST /api/v1/orders/QP-000142/invoices
Authorization: Bearer qp_live_...
Content-Type: multipart/form-data; boundary=...

key=35260912345678000199550010000123451000123456
number=12345   series=1
issuedAt=2026-09-22T14:32:10-03:00
totalAmount=1234.56
xml=@nota.xml   pdf=@danfe.pdf

201 (criada) ou 200 (mesma chave reenviada) →
{ "invoice": {
    "key": "3526...", "number": 12345, "series": 1,
    "issuedAt": "2026-09-22T14:32:10-03:00",
    "totalAmount": "1234.56", "status": "authorized",
    "xmlUrl": "https://.../api/v1/invoices/<token>.xml",
    "pdfUrl": "https://.../api/v1/invoices/<token>.pdf" } }
"""))
    add(Paragraph(
        '<b>Reenvio é esperado.</b> O UNO pode repetir a chamada à vontade: a mesma '
        '<font face="Courier">key</font> substitui os arquivos e os metadados e responde '
        '<font face="Courier">200</font>, sem criar duplicata. A garantia é uma <b>chave primária</b> '
        'no banco, e não uma checagem da aplicação — duas requisições simultâneas com a mesma chave '
        'não viram duas notas.', P))
    add(Paragraph(
        '<b>No reenvio, as URLs mudam.</b> Tokens novos são sorteados e os arquivos anteriores são '
        'apagados: a URL antiga passa a responder 404, de propósito, porque ela já circulou por '
        'e-mail e por log. Guarde sempre as URLs da última resposta.', P))
    add(Spacer(1, 6))
    add(aviso(
        'Esta rota NÃO muda o status do pedido',
        'Faturar não é despachar. A transição para <font face="Courier">shipped</font> continua '
        'exclusiva do <font face="Courier">PATCH /orders/{id}</font>, e subir a nota não mexe em '
        'nada do pedido. Quem faz as duas coisas precisa fazer as duas chamadas.'))

    for parte in endpoint('PATCH', '/orders/{id}/invoices/{key}',
                          'Cancela uma nota. Única transição aceita: authorized → canceled.'):
        add(parte)
    add(bloco("""
PATCH /api/v1/orders/QP-000142/invoices/3526...
{ "status": "canceled" }

200 → { "invoice": { ..., "status": "canceled" } }
422 → invalid_status     (qualquer valor que não seja "canceled")
404 → not_found          (a chave não é deste pedido)
"""))
    add(Paragraph(
        'Repetir o cancelamento de uma nota já cancelada responde <font face="Courier">200</font> '
        'com a mesma nota — é <i>retry</i>, não erro. A nota cancelada <b>continua</b> aparecendo no '
        'GET do pedido com <font face="Courier">status: "canceled"</font>, porque o UNO precisa do '
        'histórico completo; quem deixa de apresentá-la como válida é a loja, na conta do cliente e '
        'na rota de download.', P))

    for parte in endpoint('GET', '/orders/{id}',
                          'Passa a incluir "invoices": apenas URLs, nunca binários.'):
        add(parte)
    add(bloco("""
{ "order": { ..., "invoices": [ { "key": "...", "status": "authorized",
                                  "xmlUrl": "...", "pdfUrl": "..." } ] } }

# Pedido sem nota devolve lista VAZIA, não campo ausente.
"""))
    add(Paragraph(
        'É por aqui que o UNO confere o que já subiu, sem guardar estado próprio.', P))

    add(Paragraph('Privacidade dos arquivos', H3))
    add(Paragraph(
        'O XML da NF-e traz <b>CPF, nome e endereço</b> do comprador. Os arquivos ficam numa pasta '
        'que <b>não</b> é servida estaticamente (ao contrário de <font face="Courier">/midia</font>, '
        'que é pública por ser vitrine) e saem por uma rota que confere quem está pedindo.', P))
    add(Spacer(1, 4))
    add(tabela(
        ['Quem baixa', 'Como se identifica', 'O que consegue'],
        [
            ['UNO', 'Chave de API no Authorization', 'Todas as notas, inclusive as canceladas'],
            ['Lojista', 'Sessão do painel', 'Todas as notas, inclusive as canceladas'],
            ['Comprador', 'Sessão da conta dele', 'Só as notas dos pedidos dele, e só as autorizadas'],
            ['Qualquer outro', '—', '401 sem sessão; 404 com sessão de outra pessoa'],
        ],
        [28 * mm, 55 * mm, 82 * mm],
    ))
    add(Spacer(1, 6))
    add(Paragraph(
        'O caminho do arquivo é um <b>token sorteado de 192 bits</b> e nada mais: não é a chave da '
        'NF-e, não é o id do pedido, não é derivado de nada. XML e PDF têm tokens diferentes, então '
        'vazar um não entrega o outro. As respostas vão com '
        '<font face="Courier">X-Robots-Tag: noindex</font> e '
        '<font face="Courier">Cache-Control: no-store</font>, e não há listagem de diretório.', P))

    add(Paragraph('Validação e erros desta rota', H3))
    add(tabela(
        ['HTTP', 'code', 'Quando acontece'],
        [
            ['404', 'not_found', 'Pedido inexistente, ou chave inexistente no PATCH'],
            ['422', 'invalid_nfe_key', 'A chave não tem exatamente 44 dígitos numéricos'],
            ['422', 'invalid_invoice', 'Campo obrigatório ausente ou com tipo inválido'],
            ['422', 'invalid_status', 'PATCH com status diferente de "canceled"'],
            ['413', 'file_too_large', 'XML acima de 1 MB, PDF acima de 2 MB, ou corpo acima do teto'],
            ['415', 'unsupported_media_type', 'O conteúdo não é PDF ou o XML não é bem formado'],
            ['409', 'invoice_key_conflict', 'A chave já está registrada em OUTRO pedido'],
            ['409', 'invoice_canceled', 'Reenvio de nota cancelada — ela não volta a valer'],
        ],
        [15 * mm, 42 * mm, 108 * mm],
        mono_cols=(1,),
    ))
    add(Spacer(1, 8))
    add(aviso(
        'O tipo do arquivo é conferido pelo CONTEÚDO',
        'O PDF precisa começar com <font face="Courier">%PDF-</font> e o XML precisa ser bem '
        'formado — o <font face="Courier">Content-Type</font> declarado não é levado em conta, '
        'porque quem o escreve é o cliente. Em compensação, o '
        '<font face="Courier">application/octet-stream</font> que muitas bibliotecas HTTP mandam por '
        'padrão é aceito sem drama. <b>XML com <font face="Courier">&lt;!DOCTYPE&gt;</font> ou '
        '<font face="Courier">&lt;!ENTITY&gt;</font> é recusado</b>: NF-e autorizada nunca tem '
        'declaração de entidade, e é por ela que entra o XXE.'))

    # ----------------------------------------------- 4.7 variações ----
    add(PageBreak())
    add(Paragraph('4.7 Produto com variações (grade)', H2))
    add(Paragraph(
        'A loja passou a ter um <b>produto pai</b>, montado no painel, que agrupa produtos já '
        'existentes no catálogo e os apresenta numa página só, com um seletor por eixo '
        '(Tamanho, Cor…). <b>Nada disso muda o contrato de integração.</b>', P))
    add(Spacer(1, 4))
    add(aviso(
        'O agrupamento morre na vitrine',
        'O UNO continua mandando <b>um produto por variação</b>, com '
        '<font face="Courier">id</font> = <font face="Courier">sku</font> = código do produto. O '
        'grupo <b>não é comprável</b>: não tem preço, não tem estoque, não tem SKU, não entra no '
        'carrinho e <b>não vira item de pedido</b>. Um pedido com duas variações do mesmo grupo é '
        'indistinguível de um pedido de dois produtos soltos.'))
    add(Spacer(1, 6))
    add(tabela(
        ['Endpoint', 'Muda?'],
        [
            ['POST /products/batch', '<b>Não</b>'],
            ['PUT /products/{id}', '<b>Não</b> — segue atualização parcial'],
            ['PATCH /products/{id}/stock', '<b>Não</b> — estoque continua por variação'],
            ['GET /products', 'Forma <b>não</b> muda: lista plana, uma entrada por variação'],
            ['/orders/*, /categories/*, /invoices', '<b>Não</b>'],
        ],
        [95 * mm, 70 * mm],
        mono_cols=(0,),
    ))

    add(Paragraph('Campos novos, somente leitura', H3))
    add(Paragraph(
        'O <font face="Courier">GET /products</font> e o '
        '<font face="Courier">GET /products/{id}</font> passam a trazer o agrupamento de cada '
        'produto. São <b>read-only</b>: se o UNO mandar estes campos numa gravação, eles são '
        'ignorados e a resposta avisa em <font face="Courier">warnings</font>. Agrupar é decisão '
        'do painel — título, galeria e ordem dos seletores não existem no cadastro do ERP.', P))
    add(bloco("""
{
  "id": "PIR-COBRE-20",  "sku": "PIR-COBRE-20",
  "price": 240.00,       "stock": 2,
  "groupCode": "GRP-PIRAMIDE-DE-COBRE",   // null se nao agrupado
  "groupName": "Piramide de cobre",
  "options": [ { "name": "Tamanho", "value": "20cm", "position": 0 } ],
  "pendingReview": false                  // ver "produto novo", abaixo
}
"""))
    add(Paragraph(
        '<font face="Courier">groupCode</font> vem <font face="Courier">null</font> e '
        '<font face="Courier">options</font> vem <font face="Courier">[]</font> no produto sem '
        'grupo — e não ausentes: "o campo não veio" e "não está agrupado" precisam ser a mesma '
        'coisa do seu lado, senão uma loja desatualizada seria lida como catálogo todo agrupado.', P))

    add(Paragraph('Produto novo chega RETIDO', H3))
    add(Paragraph(
        'Esta é a única mudança de comportamento que o UNO sente. Produto <b>criado</b> pela API '
        'entra na loja com <font face="Courier">pendingReview: true</font> e <b>não aparece na '
        'vitrine</b> até a lojista conferir, em Painel → Variações, se ele é uma peça solta ou a '
        'variação de um grupo.', P))
    add(Spacer(1, 4))
    add(aviso(
        'O que isso significa, e o que NÃO significa',
        'A gravação <b>funciona normalmente</b>: 201, o produto existe, aparece no '
        '<font face="Courier">GET /products</font> e a sua reconciliação de vínculo o encontra. '
        'A resposta traz o aviso em <font face="Courier">warnings</font>. <b>Atualização não '
        'retém</b>: produto que já estava publicado nunca sai da vitrine por causa de um envio '
        'seu. E a retenção é <b>desligável</b> pela lojista, em Painel → Configurações — quem '
        'vende só produto simples volta ao comportamento de antes.'))
    add(Spacer(1, 6))
    add(Paragraph(
        'O motivo é o card duplicado: quando existe um grupo e o UNO cria a variação nova, ela '
        'apareceria na vitrine como card solto <b>ao lado</b> do card do grupo — a mesma peça em '
        'dois lugares, sem erro em lugar nenhum, até alguém reparar.', P))

    add(Paragraph('Regras que a loja garante', H3))
    add(tabela(
        ['Regra', 'Como a loja garante'],
        [
            ['O item do pedido carrega o SKU da VARIAÇÃO',
             'O carrinho recusa o grupo: o botão do card abre a página para escolher'],
            ['O mesmo SKU não está em dois grupos',
             'O vínculo é uma coluna do produto, não uma tabela de ligação'],
            ['Estoque é sempre por variação',
             'O grupo não tem saldo; o seletor desabilita a opção esgotada'],
            ['Agrupar não altera estoque, preço nem pedido',
             'O grupo só guarda conteúdo de vitrine e o vínculo'],
            ['Produto sem grupo se comporta como antes',
             'Nenhum caminho novo passa por ele'],
        ],
        [78 * mm, 87 * mm],
    ))
    add(Spacer(1, 8))
    add(Paragraph(
        'Casos de borda, resolvidos: variação que o UNO desativa sai do seletor, e o grupo some da '
        'vitrine quando a última sair; grupo com <b>uma</b> variação renderiza como produto '
        'simples, sem seletor; combinação esgotada <b>aparece desabilitada</b>, não some; duas '
        'variações do mesmo grupo no carrinho são duas linhas; o card mostra o <b>menor</b> preço '
        'entre as variações com estoque; e a busca encontra o grupo pelo nome dele <b>ou por '
        'qualquer SKU</b> das variações.', P))

    # ---------------------------------------------------- 5. webhooks ----
    add(PageBreak())
    add(Paragraph('5. Webhooks da loja', H1))
    add(Paragraph(
        'Cadastro em <b>Painel → Integrações → Webhooks</b>: uma URL por evento. A loja envia '
        'POST com JSON e o header <font face="Courier">X-Queops-Event</font>.', P))

    add(Paragraph('5.1 order.created', H2))
    add(bloco("""
POST <sua URL>
X-Queops-Event: order.created

{ "orderId": "QP-000142", "total": 387.44,
  "email": "maria@exemplo.com", "status": "aprovado" }
"""))
    add(aviso(
        'Atenção ao vocabulário de status deste evento',
        'Aqui <font face="Courier">status</font> traz o resultado da <b>cobrança</b> '
        '("aprovado" ou "aguardando"), e não o status do pedido ("paid", "pending") usado em todo o '
        'resto da API. São dois vocabulários no mesmo nome de campo — uma inconsistência da loja, '
        'já registrada para correção. Até lá: não compare este campo com os status da seção 4; '
        'busque o pedido em <font face="Courier">GET /orders/{id}</font> e use o status de lá.'))

    add(Paragraph('5.2 order.status_changed', H2))
    add(bloco("""
X-Queops-Event: order.status_changed

# quando a mudança vem do fluxo de pagamento:
{ "orderId": "QP-000142", "status": "paid", "detalhe": "accredited" }

# quando vem de PATCH /api/v1/orders/{id}:
{ "orderId": "QP-000142", "status": "shipped" }
"""))
    add(Paragraph(
        'O campo <font face="Courier">detalhe</font> existe só no primeiro caso. Trate-o como '
        'opcional.', P))

    add(Paragraph('5.3 Entrega: o que a loja garante e o que não garante', H2))
    add(tabela(
        ['Aspecto', 'Hoje'],
        [
            ['Tentativas', '<b>Uma só.</b> Sem repetição automática, sem fila.'],
            ['Timeout', '5 segundos. Responda rápido e processe depois.'],
            ['Resposta esperada', 'Qualquer 2xx. A loja não lê o corpo.'],
            ['Assinatura', '<b>Não há.</b> Não é possível provar que o POST veio da loja.'],
            ['Ordem', 'Não garantida: dois eventos próximos podem chegar fora de ordem.'],
            ['Duplicidade', 'Possível. Trate <font face="Courier">orderId</font> + status como idempotente.'],
        ],
        [40 * mm, 125 * mm],
    ))
    add(Spacer(1, 8))
    add(aviso(
        'Consequência prática para o UNO',
        'Enquanto não houver assinatura e repetição (seção 7.7), o webhook deve ser tratado como '
        '<b>dica</b>, não como verdade: ao recebê-lo, busque o pedido pela API antes de faturar. E '
        'mantenha a varredura periódica com <font face="Courier">since</font> — é ela que recupera '
        'o aviso que se perdeu. Nunca aceite o corpo do webhook como ordem de faturamento: sem '
        'assinatura, qualquer pessoa que descubra a URL pode enviar um.'))

    # -------------------------------------------- 6. fonte da verdade ----
    add(PageBreak())
    add(Paragraph('6. Fonte da verdade: ERP manda, painel mantém autonomia', H1))
    add(Paragraph(
        'A regra do cliente é clara e, tomada ao pé da letra, contraditória: <b>preço e estoque vêm '
        'do ERP</b>, mas <b>o painel precisa poder alterar quando necessário</b>. Sem um mecanismo '
        'explícito, o que acontece é o pior dos dois mundos — a lojista corrige um preço, o próximo '
        'ciclo do ERP o sobrescreve, e a conclusão natural é "o site está com defeito".', P))

    add(Paragraph('6.1 Como funciona a trava por campo (implementado)', H2))
    add(Paragraph(
        'Cada produto tem uma lista de campos travados. Quando alguém salva uma alteração no '
        'painel, <b>os campos que mudaram de valor</b> entram nessa lista e passam a ignorar o ERP. '
        'A comparação é por valor, não por presença: o painel envia o produto inteiro a cada '
        'salvamento, então tratar tudo como edição travaria o cadastro completo no primeiro clique '
        '— e o ERP nunca mais atualizaria nada.', P))
    add(bloco("""
# 1. a lojista muda o preço no painel: 189,90 → 149,90
#    → o campo "price" é travado automaticamente

# 2. o ERP manda preço e estoque no ciclo seguinte
PUT /api/v1/products/piramide-cobre-15cm-1001
{ "price": 210, "stock": 40 }

200 → { "applied": ["stock"],
        "ignored": [ { "field": "price", "reason": "locked_in_panel" } ] }

# 3. estado real: preço 149,90 (do painel) e estoque 40 (do ERP)

# 4. quando a promoção acabar, o painel solta a trava e o ERP volta a mandar:
#    Painel → Produtos → (produto) → cadeado ao lado do campo, ou
#    Painel → Produtos → "Travas do ERP" (vários produtos de uma vez)

# o produto também informa as travas na leitura, para o ERP saber antes:
GET /api/v1/products/{id} → { "product": { ..., "lockedFields": ["price"] } }
"""))
    add(Paragraph(
        'O ponto crítico do contrato: campo travado devolve <b>200 com o campo em '
        '<font face="Courier">ignored</font></b>, e não erro. Recusar a requisição inteira faria o '
        'ERP repetir para sempre um envio que nunca vai passar; devolver 200 mudo faria o ERP '
        'acreditar que aplicou. A terceira via — aceitar o que dá e relatar o que não deu — é a '
        'única que permite ao UNO registrar a divergência e seguir. <b>Do lado do UNO, isso precisa '
        'virar log ou alerta</b>: divergência silenciosa entre ERP e loja é o defeito que aparece '
        'no faturamento, semanas depois.', P))

    add(Paragraph(
        '<b>Quem trava e quem solta é a lojista, no painel.</b> A trava nasce de dois jeitos: '
        'ao salvar um campo alterado (só o campo que mudou; para estoque, preço, peso e ativo o '
        'painel pergunta antes) ou por escolha, no cadeado ao lado do campo, sem mexer no valor. '
        'Soltar é no mesmo cadeado, ou em massa na tela "Travas do ERP", que também filtra a '
        'lista por campo travado. <b>Soltar a trava não altera o valor:</b> o produto fica como '
        'está até o ERP enviar de novo — depois de combinar uma liberação, reenvie o produto. '
        'A API não tem rota para soltar trava: <font face="Courier">lockedFields</font> é somente '
        'leitura para o ERP.', P))

    add(Paragraph('6.2 Matriz de responsabilidade sugerida', H2))
    add(tabela(
        ['Campo', 'Dono', 'Observação'],
        [
            ['stock', 'ERP', 'Absoluto, a cada ciclo. Aceita fração. Travável no painel.'],
            ['categoryCode', 'ERP', 'Código da categoria no ERP. Precisa estar amarrado (seção 4.1).'],
            ['category', 'Loja', 'Slug — está na URL pública. O ERP lê, mas manda categoryCode.'],
            ['price / oldPrice', 'ERP', 'Travável para promoção pontual da loja.'],
            ['sku', 'ERP', 'Chave de conciliação; a loja não deve alterar.'],
            ['name / description', 'ERP com sobrescrita', 'A loja costuma preferir o texto de vitrine ao do ERP.'],
            ['weight', 'ERP', 'Número, em quilos. Alimenta o frete; vazio custa dinheiro (seção 4).'],
            ['weightLabel', 'Painel', 'Medida exibida na vitrine. O ERP pode ignorar.'],
            ['productionDays', 'Painel ou ERP', 'Dias úteis de fabricação. Ver venda sob encomenda (seção 4).'],
            ['height / width / length', 'ERP', 'Caixa de envio, em centímetros. Travável no painel.'],
            ['image', 'ERP com sobrescrita', 'Endereço público; a loja baixa (4.2.1). Travável no painel.'],
            ['longDescription / tag / highlight', 'Loja', 'Conteúdo de vitrine; o ERP não deve enviar.'],
            ['active', 'ERP com sobrescrita', 'ERP inativa por descontinuação; loja, por curadoria.'],
            ['status do pedido', 'Compartilhado', 'Loja até paid; ERP de paid em diante.'],
        ],
        [50 * mm, 33 * mm, 82 * mm],
        mono_cols=(0,),
    ))

    # ----------------------------------------------- 7. a construir ----
    add(PageBreak())
    add(Paragraph('7. O que precisa ser construído', H1))
    add(Paragraph(
        'Itens do lado da <b>loja</b>, com o contrato proposto para o UNO já poder programar '
        'contra ele. Nenhum depende do outro; podem ser feitos na ordem que a integração exigir.', P))

    add(Paragraph('7.1 Sincronização incremental do catálogo', H3))
    add(Paragraph(
        'Com ~1.400 itens, baixar o catálogo inteiro a cada ciclo é desperdício dos dois lados. '
        'Hoje a leitura não filtra por data e a listagem traz só produtos ativos.', P))
    add(bloco("""
GET /api/v1/products?since=2026-08-30T00:00:00Z&includeInactive=1
"""))
    add(Paragraph('7.2 Paginação em /orders e /customers', H3))
    add(Paragraph(
        'Hoje o corte é 200 pedidos e 500 clientes, sem cursor — acima disso um ciclo perde '
        'registro em silêncio.', P))
    add(bloco("""
GET /api/v1/orders?limit=100&cursor=<opaco>
→ { "orders": [...], "nextCursor": "..." }      # ausente na última página
"""))
    add(Paragraph('7.3 Cancelamento completo a partir do ERP', H3))
    add(Paragraph(
        'Mudar o status para <font face="Courier">canceled</font> pela rota atual só grava o status: '
        'não devolve estoque nem estorna. O endpoint abaixo faria a coisa completa.', P))
    add(bloco("""
POST /api/v1/orders/{id}/cancel
{ "reason": "ruptura de estoque" }
→ devolve estoque (uma única vez) e registra o motivo
"""))
    add(Paragraph('7.4 Assinatura e repetição dos webhooks', H3))
    add(Paragraph(
        'Assinatura HMAC-SHA256 do corpo com segredo compartilhado, no padrão que a loja já usa '
        'para o Mercado Pago, mais três tentativas com espera crescente.', P))
    add(bloco("""
X-Queops-Event: order.created
X-Queops-Signature: t=1787061681,v1=<hmac_sha256(segredo, "t.corpo")>
"""))

    # ------------------------------------------------------ 8. erros ----
    add(PageBreak())
    add(Paragraph('8. Erros', H1))
    add(Paragraph(
        'Todo erro sai no mesmo formato, e o <font face="Courier">code</font> é estável — trate por '
        'ele, nunca pela mensagem, que é escrita para gente e muda.', P))
    add(bloco("""
{ "error": { "code": "invalid_stock", "message": "Informe \\"stock\\" como um inteiro não negativo." } }
"""))
    add(Spacer(1, 6))
    add(tabela(
        ['HTTP', 'code', 'Quando acontece', 'O que o UNO deve fazer'],
        [
            ['401', 'invalid_api_key', 'Chave ausente, errada ou revogada', 'Parar o ciclo e alertar; não repetir'],
            ['404', 'not_found', 'Produto ou pedido inexistente', 'Registrar divergência de cadastro'],
            ['422', 'invalid_stock', 'stock negativo ou não inteiro', 'Corrigir o dado na origem'],
            ['422', 'invalid_status', 'Status fora da lista permitida', 'Corrigir o mapeamento'],
            ['422', 'invalid_field', 'Valor recusado na gravação (preço negativo, nome vazio…)',
             'Corrigir o dado; a mensagem nomeia o campo'],
            ['422', 'missing_name', 'Produto novo sem "name"', 'Enviar o nome, ou conferir o id'],
            ['422', 'invalid_batch', 'Lote sem "products" ou vazio', 'Corrigir o corpo'],
            ['422', 'batch_too_large', 'Mais de 200 produtos no lote', 'Dividir em lotes de 200'],
            ['422', 'invalid_nfe_key', 'Chave de NF-e sem 44 dígitos', 'Corrigir a chave na origem'],
            ['409', 'invoice_key_conflict', 'Chave de NF-e já usada em outro pedido',
             'Conferir a que pedido a nota pertence'],
            ['409', 'invoice_canceled', 'Reenvio de nota cancelada',
             'Emitir nota nova; cancelada não reativa'],
            ['413', 'file_too_large', 'XML acima de 1 MB ou PDF acima de 2 MB',
             'Reduzir o arquivo; não repetir igual'],
            ['415', 'unsupported_media_type', 'Conteúdo não é PDF, ou XML mal formado',
             'Conferir o arquivo antes de reenviar'],
            ['500', 'schema_outdated', 'Banco da loja desatualizado após um deploy',
             'Avisar o responsável: falta rodar a migração'],
            ['500', 'internal_error', 'Falha inesperada', 'Repetir com espera crescente'],
            ['503', 'db_unavailable', 'Banco fora do ar', 'Repetir com espera crescente'],
        ],
        [15 * mm, 33 * mm, 60 * mm, 57 * mm],
        mono_cols=(1,),
    ))
    add(Spacer(1, 8))
    add(Paragraph(
        'Não há limite de requisições (<i>rate limit</i>) nos endpoints v1 hoje. Isso não é convite: '
        'a loja e a API dividem o mesmo processo Node, então um laço agressivo do ERP degrada a '
        'vitrine para os clientes. Cadencie do lado do UNO.', P))

    # ------------------------------------------------- 9. checklist ----
    add(PageBreak())
    add(Paragraph('9. Checklist de homologação', H1))
    add(Paragraph(
        'Sequência mínima para considerar a integração aprovada. Cada passo é verificável e tem um '
        'resultado esperado — se algum falhar, o problema está antes, não depois.', P))
    add(Spacer(1, 4))
    add(tabela(
        ['#', 'Passo', 'Resultado esperado'],
        [
            ['1', 'Gerar a chave no painel e guardá-la no cofre do UNO',
             'A chave aparece uma única vez'],
            ['2', 'GET /products com a chave', '200 e o catálogo; 401 sem a chave'],
            ['3', 'PATCH /products/{id}/stock com um valor conhecido',
             'O painel mostra o novo estoque na hora'],
            ['4', 'PATCH com stock negativo', '422 invalid_stock (a loja recusa dado inválido)'],
            ['5', 'PUT /products/{id} com um produto novo',
             '201 e criado:true; o produto aparece no painel'],
            ['6', 'PUT com um campo escrito errado ("preco")',
             '200 com o aviso em warnings — e o preço NÃO muda'],
            ['7', 'Editar o preço desse produto no painel e repetir o PUT',
             'price vem em ignored; o valor do painel permanece'],
            ['8', 'POST /products/batch com 3 itens, um inválido',
             '200 com gravados:2, falhas:1 e o motivo do item ruim'],
            ['9', 'Fazer uma compra de teste na loja',
             'Webhook order.created chega na URL do UNO'],
            ['10', 'Buscar o pedido por GET /orders/{id} a partir do aviso',
             'Itens, valores e status conferem com a tela'],
            ['10b', 'Conferir shippingAddress e shippingService nesse pedido',
             'Endereço completo e transportadora escolhida pelo cliente'],
            ['11', 'PATCH /orders/{id} para shipped',
             'Painel mostra "enviado"; webhook order.status_changed dispara'],
            ['12', 'Desligar a URL do webhook e fazer outra compra',
             'A varredura por since encontra o pedido — prova o plano B'],
            ['13', 'POST /orders/{id}/invoices com o XML e o DANFE de uma nota de teste',
             '201; o pedido passa a trazer invoices e o status NÃO muda'],
            ['13b', 'Repetir o mesmo POST, com a mesma key',
             '200, sem duplicata — e as URLs anteriores param de responder'],
            ['13c', 'Abrir a xmlUrl sem a chave de API',
             '401; com a conta do comprador dono do pedido, 200'],
            ['14', 'Criar um produto novo pela API',
             '201 com pendingReview:true e o aviso da retenção em warnings'],
            ['14b', 'Procurá-lo no GET /products',
             'Aparece normalmente — a reconciliação de vínculo não é afetada'],
            ['15', 'Agrupar duas variações no painel e ler o GET /products',
             'Lista continua plana; cada uma traz groupCode, groupName e options'],
            ['15b', 'PUT /products/{id} mandando groupCode',
             '200, o campo é IGNORADO e o aviso vem em warnings'],
            ['15c', 'Comprar duas variações do mesmo grupo e ler GET /orders/{id}',
             'Duas linhas, com o SKU de cada variação; o código do grupo em lugar nenhum'],
            ['16', 'Revogar a chave no painel e repetir o passo 2',
             '401 imediato'],
        ],
        [8 * mm, 82 * mm, 75 * mm],
    ))
    add(Spacer(1, 10))
    add(Paragraph('9.1 Contato técnico e ambiente', H2))
    add(tabela(
        ['Item', 'Valor'],
        [
            ['Produção', f'{BASE}/api/v1'],
            ['Homologação', 'Não há ambiente separado. Combine uma janela e use produtos de teste '
                            'inativos — assim nada aparece na vitrine.'],
            ['Painel da loja', f'{BASE}/admin → Integrações → API'],
            ['Responsável técnico', 'Marcelo Oliveira — marcelo.oliveira@unosolucoes.com.br'],
            ['Stack da loja', 'Node 20+ · Express · MySQL 8 / MariaDB · React'],
        ],
        [38 * mm, 127 * mm],
    ))
    add(Spacer(1, 12))
    add(Paragraph(
        'Este manual descreve o estado do código na data da capa. As seções 1 e 7 são as que mudam '
        'quando a loja evoluir — confira a versão antes de começar uma implementação nova.',
        ParagraphStyle('fim', parent=P_PEQ, alignment=TA_LEFT)))

    doc.build(s)
    print(f'PDF gerado: {saida}')


if __name__ == '__main__':
    construir()
