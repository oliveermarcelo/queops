-- ---------------------------------------------------------------------
-- VOLTA ATRÁS das dimensões da caixa de envio por produto.
--
-- O que a migração fez
-- --------------------
-- Acrescentou três colunas em `products`, todas com padrão 0:
--
--   height_cm, width_cm, length_cm   medidas da caixa de envio, em centímetros
--
-- Nada de existente foi alterado. Produto com as três em 0 se comporta como
-- antes.
--
-- A venda sob encomenda, que subiu junto, acrescentou uma coluna:
--
--   order_items.stock_taken   quanto o item baixou do estoque (NULL = tudo)
--
-- e uma opção dentro das configurações da loja (`madeToOrder`), desligada por
-- padrão. Para desligar basta o painel: Configurações → Venda sob encomenda.
--
-- Por que desfazer não é automático
-- ---------------------------------
-- A migração da loja é aditiva e só anda para a frente, de propósito. Apagar
-- coluna é decisão de gente, com backup feito.
--
-- Antes de rodar
-- --------------
-- 1. Volte o código para a versão anterior (o código antigo ignora as colunas;
--    dá para deixar as colunas lá sem prejuízo nenhum).
-- 2. Faça backup: as medidas enviadas pelo ERP se perdem ao apagar a coluna.
-- ---------------------------------------------------------------------

ALTER TABLE products
  DROP COLUMN height_cm,
  DROP COLUMN width_cm,
  DROP COLUMN length_cm;

-- Só apague esta depois de conferir que não há pedido sob encomenda em aberto:
-- sem ela, cancelar um desses pedidos devolve ao estoque a quantidade inteira.
ALTER TABLE order_items DROP COLUMN stock_taken;
