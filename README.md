# Central de Vendas

Prospecção de comércios para os adesivos NFC + QR Code: fila do dia, roteiros, WhatsApp, clientes e pedidos.

## Pela internet
Abra o endereço do GitHub Pages deste repositório e entre com seu e-mail e senha. Funciona no celular e no computador.

## No computador
1. Dê dois cliques em `INICIAR-CENTRAL.bat`. Na primeira vez, ele instala o que precisa e demora alguns minutos.
2. Abra `http://localhost:5500`.
3. No celular, no mesmo Wi-Fi, use o endereço que aparece na janela preta.

Para conhecer sem salvar nada, acrescente `?exemplo=1` ao endereço.

## Onde ficam os dados
- Clientes, vendas e observações: no Firebase, atrás do login. Nada disso está neste repositório.
- `base.json` e `dados/`: empresas de fontes públicas (Overture Maps e © colaboradores do OpenStreetMap, ODbL).

## Cuidados
Não coloque senhas, arquivos `.env` nem conta de serviço do Firebase aqui: este repositório é público.

## Testes
`node --test testes/*.test.js`
