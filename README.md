# Terra Bruta

Simulador 3D sandbox de máquinas pesadas para Android, em paisagem e em português. Motor gráfico, física, terreno, modelos e sons são código próprio, sem bibliotecas externas.

## Objetivos

São quatro, opcionais e em qualquer ordem (Pausa → Objetivos):

1. Abrir estrada até a areia, ao sul, passando por mata, pedras e um barranco.
2. Levar 40 t de areia até a baia do canteiro.
3. Achar o veículo secreto.
4. Atravessar o rio, ao norte, sem molhar.


## Gerar o APK

### Pelo celular, com o GitHub (sem computador)
1. Crie um repositório vazio no GitHub e envie todos os arquivos deste projeto para o ramo `main`, incluindo a pasta `.github`.
2. Abra a aba **Actions** e aguarde o fluxo **Gerar APK** terminar.
3. Abra **Releases**, baixe `terra-bruta.apk` e instale. O Android pede permissão para instalar de fora da loja.

### Com o Android Studio
1. Abra a pasta `android` e aguarde a sincronização do Gradle.
2. Escolha **Build > Build APK(s)**. O arquivo sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

O APK é de depuração: serve para instalar e jogar. Para a Play Store, gere um pacote assinado em **Build > Generate Signed App Bundle**.

Requisitos: Android 8.0 ou mais novo e Android System WebView atualizado, com WebGL 2.

## Executar e modificar
- Jogar no navegador: abra `dist/index.html`.
- Depois de alterar algo em `src`: `node tools/build.mjs` (atualiza `dist` e o projeto Android).
- Testar a simulação: `node tests/simulacao.mjs` e `node tests/objetivos.mjs`.
- Testar a interface: `node tests/tela.mjs ./interface.mjs` (requer Playwright; ajuste o caminho no início do arquivo).

## Organização
| Pasta | Conteúdo |
|---|---|
| `src/motor` | Matemática, construtor de malhas, shaders e renderizador WebGL 2 |
| `src/mundo` | Terreno deformável, geração do mapa, obstáculos e torrões |
| `src/fisica` | Corpo rígido, contatos por impulso e colisões |
| `src/maquinas` | Modelos 3D, fichas, hidráulica e ferramentas das máquinas e veículos leves |
| `src/jogo` | Laço principal, câmeras, áudio, ajustes e salvamento |
| `src/ui` | Menus, HUD, garagem e controles de toque |
| `android` | Aplicativo Android |

## Estilos visuais
Em **Configurações > Gráficos**, o estilo **Desenho (liso)** é o padrão: cores chapadas, luz por vértice e sombra simples no chão (`src/motor/desenho.js`). O estilo **Realista (pesado)** usa sombras, reflexos e texturas por pixel e pede um celular muito potente. A nitidez cai sozinha quando o aparelho não acompanha o limite de FPS.

## Operador
O botão da porta faz o operador descer. A pé ele anda, corre, pula e entra em qualquer máquina próxima (`src/jogo/pedestre.js`). Dentro da cabine, mãos e braços acompanham volante e alavancas; na retroescavadeira o banco gira ao trocar para o braço traseiro.

## Como o terreno funciona
O mapa tem 614 x 614 m em células de 40 cm. Cada célula guarda a altura e a espessura de terra solta. Ao cavar, o solo firme empola 15%, vira carga na caçamba, cai em torrões que levam volume e desmorona no ângulo de repouso. O rolo transforma terra solta em firme.

## Limites conhecidos
- O terreno é um campo de alturas: não há túneis nem paredes negativas.
- A colisão entre máquinas e construções usa caixas orientadas, e a caçamba usa pontos de contato.
- A carga dos caminhões é uma grade de alturas, não grãos individuais.
