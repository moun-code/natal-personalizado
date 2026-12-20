# E-mail alternativo no Apps Script (3 trechos, sem trocar o script inteiro)

A cópia `google-apps-script.js` deste repositório é MAIS ANTIGA que o script publicado (o publicado tem as colunas
de códigos das opções). Por isso NÃO cole o arquivo inteiro: aplique só os trechos abaixo no script publicado.

1. Cole a função `gravarEmail2(...)` (está logo antes de `salvarOuAtualizarPedido` no arquivo) em qualquer lugar do script.
2. Em `salvarOuAtualizarPedido`, logo depois de `sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);`, adicione:
       gravarEmail2(sheet, i + 1, p.customerEmail2);
3. No fim da mesma função, logo depois de `sheet.appendRow(rowData);`, adicione:
       gravarEmail2(sheet, sheet.getLastRow(), p.customerEmail2);

Publique uma nova versão (Implantar > Gerenciar implantações > editar > Nova versão).
A coluna "E-mail 2" é criada sozinha no fim da aba "Pedidos" no primeiro pedido que trouxer o campo.
Pedidos antigos ficam sem e-mail alternativo e seguem o fluxo de sempre.
