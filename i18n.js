// 🌐 Idiomas: português (original), inglês e espanhol.
// O site é escrito em português; aqui cada texto da tela tem a tradução [inglês, espanhol].
// Textos que mudam (com nomes e números) são traduzidos pelas "regras" mais abaixo.
// O que não estiver na lista continua em português.

const T = {
  'Xadrez': ['Chess', 'Ajedrez'],
  'Jogue contra o bot, com um amigo ou online': ['Play against the bot, with a friend or online', 'Juega contra el bot, con un amigo o en línea'],
  'Madeira': ['Wood', 'Madera'], 'Verde clássico': ['Classic green', 'Verde clásico'], 'Azul': ['Blue', 'Azul'], 'Cinza': ['Gray', 'Gris'],
  'Roxo': ['Purple', 'Morado'], 'Escuro': ['Dark', 'Oscuro'], 'Mármore': ['Marble', 'Mármol'], 'Oceano': ['Ocean', 'Océano'],
  'Floresta': ['Forest', 'Bosque'], 'Doce': ['Candy', 'Dulce'], 'Gelo': ['Ice', 'Hielo'], 'Neon': ['Neon', 'Neón'],
  'Galáxia': ['Galaxy', 'Galaxia'], 'Lava': ['Lava', 'Lava'], 'Ouro': ['Gold', 'Oro'], 'Arco-íris': ['Rainbow', 'Arcoíris'],
  'Clássicas': ['Classic', 'Clásicas'], 'Ouro e prata': ['Gold and silver', 'Oro y plata'], 'Alto contraste': ['High contrast', 'Alto contraste'],
  'Rubi e safira': ['Ruby and sapphire', 'Rubí y zafiro'], 'Cristal': ['Crystal', 'Cristal'], 'Fogo e gelo': ['Fire and ice', 'Fuego y hielo'], 'Fantasma': ['Ghost', 'Fantasma'],
  '👤 Entrar': ['👤 Log in', '👤 Entrar'], '🛠️ Admin': ['🛠️ Admin', '🛠️ Admin'],
  '🎉 Você foi convidado para uma partida! Escolha um apelido e clique em': ['🎉 You were invited to a game! Choose a nickname and click', '🎉 ¡Te invitaron a una partida! Elige un apodo y haz clic en'],
  'Entrar': ['Enter', 'Entrar'], 'Seu apelido': ['Your nickname', 'Tu apodo'],
  'Contra o bot': ['Against the bot', 'Contra el bot'], 'Escolha o nível': ['Choose the level', 'Elige el nivel'],
  'Local': ['Local', 'Local'], '2 pessoas, mesmo aparelho': ['2 people, same device', '2 personas, mismo dispositivo'],
  'Online': ['Online', 'En línea'], 'Jogue com um amigo': ['Play with a friend', 'Juega con un amigo'],
  'Problemas': ['Puzzles', 'Problemas'], 'Ache o xeque-mate': ['Find the checkmate', 'Encuentra el jaque mate'],
  'Aberturas': ['Openings', 'Aperturas'], 'Treine as famosas': ['Train the famous ones', 'Entrena las famosas'],
  'Editor': ['Editor', 'Editor'], 'Monte qualquer posição': ['Set up any position', 'Arma cualquier posición'],
  'Você joga de': ['You play as', 'Juegas con'], 'Brancas': ['White', 'Blancas'], 'Pretas': ['Black', 'Negras'], 'Sortear': ['Random', 'Al azar'],
  'Nível do bot': ['Bot level', 'Nivel del bot'], '🎯 Do meu nível (pelo ELO)': ['🎯 My level (by ELO)', '🎯 De mi nivel (por ELO)'],
  '1 · Aprendiz (aleatório)': ['1 · Beginner (random)', '1 · Aprendiz (aleatorio)'], '2 · Muito fácil': ['2 · Very easy', '2 · Muy fácil'],
  '3 · Fácil': ['3 · Easy', '3 · Fácil'], '4 · Iniciante': ['4 · Novice', '4 · Principiante'], '5 · Médio': ['5 · Medium', '5 · Medio'],
  '6 · Bom': ['6 · Good', '6 · Bueno'], '7 · Forte': ['7 · Strong', '7 · Fuerte'], '8 · Muito forte': ['8 · Very strong', '8 · Muy fuerte'],
  '9 · Expert': ['9 · Expert', '9 · Experto'], '10 · Máximo 🔥': ['10 · Maximum 🔥', '10 · Máximo 🔥'],
  'Relógio': ['Clock', 'Reloj'], 'Sem relógio': ['No clock', 'Sin reloj'], 'Variante': ['Variant', 'Variante'],
  '♟️ Normal': ['♟️ Standard', '♟️ Normal'], '🎲 Xadrez 960': ['🎲 Chess960', '🎲 Ajedrez 960'], '⛰️ Rei do Morro': ['⛰️ King of the Hill', '⛰️ Rey de la Colina'],
  '✅ 3 Xeques': ['✅ Three-check', '✅ 3 Jaques'], '💥 Atômico': ['💥 Atomic', '💥 Atómico'],
  'Começar': ['Start', 'Empezar'], '⚡ Partida rápida': ['⚡ Quick match', '⚡ Partida rápida'], 'Criar sala': ['Create room', 'Crear sala'], 'ou': ['or', 'o'],
  'Problema do dia': ['Puzzle of the day', 'Problema del día'], 'Todos': ['All', 'Todos'], 'Mate em 1 (fácil)': ['Mate in 1 (easy)', 'Mate en 1 (fácil)'],
  'Mate em 2 (médio)': ['Mate in 2 (medium)', 'Mate en 2 (medio)'], 'Próximo não resolvido': ['Next unsolved', 'Siguiente sin resolver'],
  '⚡ Puzzle Rush': ['⚡ Puzzle Rush', '⚡ Puzzle Rush'],
  'Resolva o máximo de problemas em 3 minutos. Errou 3, acabou!': ['Solve as many puzzles as you can in 3 minutes. 3 mistakes and you are out!', '¡Resuelve el máximo de problemas en 3 minutos. Con 3 errores, se acaba!'],
  '⚡ Começar': ['⚡ Start', '⚡ Empezar'], '🏆 Recordes': ['🏆 Records', '🏆 Récords'],
  'O site joga os lances do outro lado; você repete os lances certos da abertura. Errou? Tente de novo. Errando 2 vezes, aparece uma dica.': ['The site plays the other side; you repeat the right opening moves. Wrong? Try again. After 2 mistakes, a hint appears.', 'El sitio juega el otro lado; tú repites las jugadas correctas de la apertura. ¿Fallaste? Intenta de nuevo. Con 2 errores aparece una pista.'],
  'Abertura': ['Opening', 'Apertura'], '📖 Treinar': ['📖 Train', '📖 Entrenar'], 'Código da sala:': ['Room code:', 'Código de sala:'],
  '📋 Copiar link de convite': ['📋 Copy invite link', '📋 Copiar enlace de invitación'],
  'Mande o link para seu amigo. A partida começa quando ele entrar.': ['Send the link to your friend. The game starts when they join.', 'Envía el enlace a tu amigo. La partida empieza cuando entre.'],
  '🔁 Revanche': ['🔁 Rematch', '🔁 Revancha'], '➜ Próximo problema': ['➜ Next puzzle', '➜ Siguiente problema'], '🔍 Rever e analisar': ['🔍 Review and analyze', '🔍 Revisar y analizar'],
  '↻ Novo jogo': ['↻ New game', '↻ Nueva partida'], '💡 Dica': ['💡 Hint', '💡 Pista'], '↶ Desfazer': ['↶ Undo', '↶ Deshacer'], '⇅ Girar': ['⇅ Flip', '⇅ Girar'],
  '🔄 Giro automático: ligado': ['🔄 Auto-flip: on', '🔄 Giro automático: activado'], '🔄 Giro automático: desligado': ['🔄 Auto-flip: off', '🔄 Giro automático: desactivado'],
  '🤝 Propor empate': ['🤝 Offer draw', '🤝 Ofrecer tablas'], '🏳️ Desistir': ['🏳️ Resign', '🏳️ Rendirse'], '☰ Menu': ['☰ Menu', '☰ Menú'],
  'Enviar': ['Send', 'Enviar'], 'Promover o peão para:': ['Promote the pawn to:', 'Promover el peón a:'],
  '🏆 Ranking de ELO': ['🏆 ELO ranking', '🏆 Ranking de ELO'], 'Geral': ['Overall', 'General'], '⚡ Bullet': ['⚡ Bullet', '⚡ Bullet'],
  '🔥 Blitz': ['🔥 Blitz', '🔥 Blitz'], '🕐 Rápida': ['🕐 Rapid', '🕐 Rápida'], 'Este mês': ['This month', 'Este mes'], 'Campeões': ['Champions', 'Campeones'],
  'Jogador': ['Player', 'Jugador'], 'ELO': ['ELO', 'ELO'], 'Partidas': ['Games', 'Partidas'],
  'Todo mundo começa com 0 de ELO, e ele nunca fica negativo. Ganhar de alguém mais forte dá mais ELO; perder para alguém mais fraco tira mais. Só contam partidas online entre duas contas, com pelo menos 2 lances de cada lado.': ['Everyone starts with 0 ELO, and it never goes negative. Beating a stronger player gives more ELO; losing to a weaker one costs more. Only online games between two accounts count, with at least 2 moves each.', 'Todos empiezan con 0 de ELO y nunca baja de cero. Ganar a alguien más fuerte da más ELO; perder contra alguien más débil quita más. Solo cuentan partidas en línea entre dos cuentas, con al menos 2 jugadas de cada lado.'],
  'Fechar': ['Close', 'Cerrar'], 'Criar conta': ['Sign up', 'Crear cuenta'], 'E-mail': ['Email', 'Correo'],
  'Apelido (aparece para os outros jogadores)': ['Nickname (shown to other players)', 'Apodo (lo ven los demás jugadores)'],
  'Senha': ['Password', 'Contraseña'], 'Confirmar senha': ['Confirm password', 'Confirmar contraseña'],
  'Apelido: 3 a 16 caracteres (letras, números ou _). Senha com pelo menos 6 caracteres.': ['Nickname: 3 to 16 characters (letters, numbers or _). Password with at least 6 characters.', 'Apodo: 3 a 16 caracteres (letras, números o _). Contraseña de al menos 6 caracteres.'],
  'Cancelar': ['Cancel', 'Cancelar'], 'Esqueci minha senha': ['I forgot my password', 'Olvidé mi contraseña'],
  '🔑 Escolha sua senha nova': ['🔑 Choose your new password', '🔑 Elige tu nueva contraseña'], 'Nova senha': ['New password', 'Nueva contraseña'], 'Salvar senha': ['Save password', 'Guardar contraseña'],
  'Sua conta ainda não tem e-mail. Adicione para poder entrar com ele:': ['Your account has no email yet. Add one to log in with it:', 'Tu cuenta aún no tiene correo. Agrégalo para entrar con él:'],
  'Salvar': ['Save', 'Guardar'], 'online (V/E/D)': ['online (W/D/L)', 'en línea (V/E/D)'], 'contra o bot (V/E/D)': ['vs bot (W/D/L)', 'contra el bot (V/E/D)'],
  'problemas': ['puzzles', 'problemas'], '🙂 Escolher avatar': ['🙂 Choose avatar', '🙂 Elegir avatar'],
  '📈 Ver meu perfil completo (gráfico de ELO e conquistas)': ['📈 See my full profile (ELO chart and achievements)', '📈 Ver mi perfil completo (gráfico de ELO y logros)'],
  '👥 Amigos': ['👥 Friends', '👥 Amigos'], 'Adicionar': ['Add', 'Agregar'],
  '🔔 Ativar notificações neste aparelho': ['🔔 Turn on notifications on this device', '🔔 Activar notificaciones en este dispositivo'],
  '🔕 Desligar notificações neste aparelho': ['🔕 Turn off notifications on this device', '🔕 Desactivar notificaciones en este dispositivo'],
  'Receba aviso no celular quando for sua vez no torneio, na correspondência ou chegar mensagem, mesmo com o site fechado.': ['Get a phone alert when it is your turn in a tournament or correspondence game, or a message arrives, even with the site closed.', 'Recibe un aviso en el celular cuando sea tu turno en el torneo, en la correspondencia o llegue un mensaje, incluso con el sitio cerrado.'],
  '📨 Partidas por correspondência': ['📨 Correspondence games', '📨 Partidas por correspondencia'],
  'Jogue com calma: cada um tem 1 dia para fazer o lance. Desafie um amigo pelo botão 📨 na lista de amigos.': ['Play slowly: each player has 1 day per move. Challenge a friend with the 📨 button in the friends list.', 'Juega con calma: cada uno tiene 1 día por jugada. Desafía a un amigo con el botón 📨 en la lista de amigos.'],
  '📜 Últimas partidas online': ['📜 Latest online games', '📜 Últimas partidas en línea'], '✉️ Trocar e-mail': ['✉️ Change email', '✉️ Cambiar correo'],
  '🔑 Trocar senha': ['🔑 Change password', '🔑 Cambiar contraseña'], 'Sair da conta': ['Log out', 'Cerrar sesión'],
  '👁 Partidas acontecendo agora': ['👁 Games happening now', '👁 Partidas en curso'], '🏟️ Torneios': ['🏟️ Tournaments', '🏟️ Torneos'],
  '🏆 Mata-mata': ['🏆 Knockout', '🏆 Eliminatoria'], '⚡ Arena': ['⚡ Arena', '⚡ Arena'], 'dura 15 min': ['lasts 15 min', 'dura 15 min'],
  'dura 30 min': ['lasts 30 min', 'dura 30 min'], 'dura 45 min': ['lasts 45 min', 'dura 45 min'], 'dura 1 hora': ['lasts 1 hour', 'dura 1 hora'],
  'até 4 jogadores': ['up to 4 players', 'hasta 4 jugadores'], 'até 8 jogadores': ['up to 8 players', 'hasta 8 jugadores'],
  'até 16 jogadores': ['up to 16 players', 'hasta 16 jugadores'], 'até 32 jogadores': ['up to 32 players', 'hasta 32 jugadores'],
  'ELO mín.': ['Min ELO', 'ELO mín.'], 'ELO máx.': ['Max ELO', 'ELO máx.'], '⏰ Começa sozinho às': ['⏰ Starts automatically at', '⏰ Empieza solo a las'],
  '➕ Criar torneio': ['➕ Create tournament', '➕ Crear torneo'], 'Cancelar edição': ['Cancel editing', 'Cancelar edición'],
  '🗓️ Torneio semanal automático': ['🗓️ Automatic weekly tournament', '🗓️ Torneo semanal automático'],
  'O site cria sozinho um torneio toda semana, no dia e hora abaixo (horário de Brasília). As inscrições abrem 1 hora antes e ele começa sozinho.': ['The site creates a tournament every week on the day and time below (Brasília time). Sign-ups open 1 hour before and it starts automatically.', 'El sitio crea un torneo cada semana en el día y hora de abajo (hora de Brasilia). Las inscripciones abren 1 hora antes y empieza solo.'],
  'Ligado': ['On', 'Activado'], 'Domingo': ['Sunday', 'Domingo'], 'Segunda': ['Monday', 'Lunes'], 'Terça': ['Tuesday', 'Martes'],
  'Quarta': ['Wednesday', 'Miércoles'], 'Quinta': ['Thursday', 'Jueves'], 'Sexta': ['Friday', 'Viernes'], 'Sábado': ['Saturday', 'Sábado'],
  '⚡ Arena (30 min)': ['⚡ Arena (30 min)', '⚡ Arena (30 min)'], '💾 Salvar': ['💾 Save', '💾 Guardar'], '📚 Aprenda xadrez': ['📚 Learn chess', '📚 Aprende ajedrez'],
  'vitórias seguidas': ['wins in a row', 'victorias seguidas'], '📈 ELO ao longo do tempo': ['📈 ELO over time', '📈 ELO a lo largo del tiempo'],
  '📊 Estatísticas': ['📊 Statistics', '📊 Estadísticas'], 'Carregando...': ['Loading...', 'Cargando...'], '🏅 Conquistas': ['🏅 Achievements', '🏅 Logros'],
  '📜 Últimas partidas': ['📜 Latest games', '📜 Últimas partidas'], '🔍 Rever partida': ['🔍 Review game', '🔍 Revisar partida'],
  '🔬 Analisar com Stockfish': ['🔬 Analyze with Stockfish', '🔬 Analizar con Stockfish'], '⬇️ Baixar PGN': ['⬇️ Download PGN', '⬇️ Descargar PGN'],
  'Procurando oponente...': ['Looking for an opponent...', 'Buscando oponente...'], '🚩 Denunciar mensagem': ['🚩 Report message', '🚩 Denunciar mensaje'],
  'Motivo': ['Reason', 'Motivo'], 'Xingamento ou ofensa': ['Insult or offense', 'Insulto u ofensa'], 'Assédio ou ameaça': ['Harassment or threat', 'Acoso o amenaza'],
  'Spam ou propaganda': ['Spam or advertising', 'Spam o publicidad'], 'Trapaça': ['Cheating', 'Trampa'], 'Outro': ['Other', 'Otro'],
  'Detalhes (opcional)': ['Details (optional)', 'Detalles (opcional)'], 'Enviar denúncia': ['Send report', 'Enviar denuncia'],
  '🛠️ Painel do administrador': ['🛠️ Admin panel', '🛠️ Panel de administrador'], '📊 Resumo': ['📊 Summary', '📊 Resumen'],
  '🚩 Denúncias': ['🚩 Reports', '🚩 Denuncias'], '👥 Contas': ['👥 Accounts', '👥 Cuentas'], '🔐 Logins': ['🔐 Logins', '🔐 Inicios de sesión'],
  '♟️ Salas': ['♟️ Rooms', '♟️ Salas'], '📜 Partidas': ['📜 Games', '📜 Partidas'], '🚫 IPs': ['🚫 IPs', '🚫 IPs'], '🕵️ Trapaça': ['🕵️ Cheating', '🕵️ Trampas'],
  '🛡️ Clubes': ['🛡️ Clubs', '🛡️ Clubes'],
  'Entre num clube (ou crie o seu). Quando membros de clubes diferentes jogam online valendo ELO, o clube de quem ganha leva 2 pontos (empate: 1). O clube com mais pontos na semana é o campeão!': ['Join a club (or create yours). When members of different clubs play rated online games, the winner\'s club gets 2 points (draw: 1). The club with the most points in the week is the champion!', 'Únete a un club (o crea el tuyo). Cuando miembros de clubes distintos juegan en línea con ELO, el club del ganador suma 2 puntos (tablas: 1). ¡El club con más puntos de la semana es el campeón!'],
  '➕ Criar clube': ['➕ Create club', '➕ Crear club'], '⭐ Partidas da semana': ['⭐ Games of the week', '⭐ Partidas de la semana'],
  'As partidas mais fortes dos últimos 7 dias (e as escolhidas pelo administrador). Clique em ▶ para rever e analisar.': ['The strongest games of the last 7 days (and the admin\'s picks). Click ▶ to review and analyze.', 'Las partidas más fuertes de los últimos 7 días (y las elegidas por el administrador). Haz clic en ▶ para revisar y analizar.'],
  '🎯 Missões do dia': ['🎯 Daily missions', '🎯 Misiones del día'],
  'Todo dia (à meia-noite de Brasília) aparecem 3 missões novas. Complete e resgate as moedas!': ['Every day (at midnight Brasília time) 3 new missions appear. Complete them and claim your coins!', 'Cada día (a medianoche de Brasilia) aparecen 3 misiones nuevas. ¡Complétalas y canjea tus monedas!'],
  '🛍️ Loja': ['🛍️ Shop', '🛍️ Tienda'],
  'Compre tabuleiros, peças e avatares especiais. Depois de comprar, escolha no 🎨 / ♟ lá em cima (ou no seu perfil, para avatares).': ['Buy boards, pieces and special avatars. After buying, choose them in 🎨 / ♟ at the top (or in your profile, for avatars).', 'Compra tableros, piezas y avatares especiales. Después de comprar, elígelos en 🎨 / ♟ arriba (o en tu perfil, para avatares).'],
  '⚡ Recordes do Puzzle Rush': ['⚡ Puzzle Rush records', '⚡ Récords de Puzzle Rush'], 'Pontos': ['Points', 'Puntos'],
  '✏️ Editor de posição': ['✏️ Position editor', '✏️ Editor de posición'],
  'Escolha uma peça embaixo e clique nas casas para colocar. Clique de novo na mesma peça para tirar. Com 🧽 você apaga casas.': ['Pick a piece below and click squares to place it. Click the same piece again to remove it. 🧽 erases squares.', 'Elige una pieza abajo y haz clic en las casillas para ponerla. Haz clic otra vez para quitarla. Con 🧽 borras casillas.'],
  'Quem joga': ['Side to move', 'Quién juega'], '♟ Posição inicial': ['♟ Starting position', '♟ Posición inicial'], '🗑 Limpar': ['🗑 Clear', '🗑 Limpiar'],
  '⇅ Virar': ['⇅ Flip', '⇅ Girar'], '🤖 Jogar contra o bot': ['🤖 Play against the bot', '🤖 Jugar contra el bot'], '👥 Jogar a dois': ['👥 Play two players', '👥 Jugar entre dos'],
  '🔬 Melhor lance': ['🔬 Best move', '🔬 Mejor jugada'], '⚠️ Conexão perdida. Tentando reconectar...': ['⚠️ Connection lost. Reconnecting...', '⚠️ Conexión perdida. Reconectando...'],
  'Tema do tabuleiro': ['Board theme', 'Tema del tablero'], 'Estilo das peças': ['Piece style', 'Estilo de piezas'], 'Missões e loja': ['Missions and shop', 'Misiones y tienda'],
  'Instalar como app': ['Install as app', 'Instalar como app'], 'Desligar sons': ['Turn sounds off', 'Desactivar sonidos'], 'Ligar sons': ['Turn sounds on', 'Activar sonidos'],
  'Ranking': ['Ranking', 'Ranking'], 'Aulas de xadrez': ['Chess lessons', 'Clases de ajedrez'], 'Torneios': ['Tournaments', 'Torneos'],
  'Assistir partidas ao vivo': ['Watch live games', 'Ver partidas en vivo'], 'Clubes': ['Clubs', 'Clubes'], 'Partidas da semana': ['Games of the week', 'Partidas de la semana'],
  'Fechar aviso': ['Close notice', 'Cerrar aviso'], 'Como quer ser chamado?': ['What should we call you?', '¿Cómo quieres que te llamen?'], 'CÓDIGO': ['CODE', 'CÓDIGO'],
  'Filtrar problemas': ['Filter puzzles', 'Filtrar problemas'], 'Mande uma mensagem...': ['Send a message...', 'Envía un mensaje...'], 'seu@email.com': ['you@email.com', 'tu@correo.com'],
  'Nome do amigo': ['Friend\'s name', 'Nombre del amigo'], 'Novo e-mail': ['New email', 'Nuevo correo'], 'Sua senha': ['Your password', 'Tu contraseña'],
  'Senha atual': ['Current password', 'Contraseña actual'], 'Escreva uma mensagem...': ['Write a message...', 'Escribe un mensaje...'], 'Atualizar': ['Refresh', 'Actualizar'],
  'Nome do torneio': ['Tournament name', 'Nombre del torneo'], 'Tipo de torneio': ['Tournament type', 'Tipo de torneo'], 'Duração da arena': ['Arena length', 'Duración de la arena'],
  'Máximo de jogadores': ['Max players', 'Máximo de jugadores'], 'sem': ['none', 'sin'],
  'Deixe vazio para não ter mínimo': ['Leave empty for no minimum', 'Déjalo vacío para no tener mínimo'],
  'Deixe vazio para não ter máximo': ['Leave empty for no maximum', 'Déjalo vacío para no tener máximo'],
  'Deixe vazio para você começar na mão': ['Leave empty to start it manually', 'Déjalo vacío para empezarlo manualmente'],
  'Descrição / regras (opcional)': ['Description / rules (optional)', 'Descripción / reglas (opcional)'], 'Dia da semana': ['Day of the week', 'Día de la semana'],
  'Hora': ['Time', 'Hora'], 'Tipo': ['Type', 'Tipo'], 'Vantagem (branco embaixo)': ['Advantage (white at the bottom)', 'Ventaja (blancas abajo)'],
  'Início': ['Start', 'Inicio'], 'Voltar (←)': ['Back (←)', 'Atrás (←)'], 'Avançar (→)': ['Forward (→)', 'Adelante (→)'], 'Fim': ['End', 'Fin'], 'Girar': ['Flip', 'Girar'],
  'Conte o que aconteceu': ['Tell us what happened', 'Cuenta lo que pasó'], 'Ícone do clube': ['Club icon', 'Ícono del club'], 'Nome do clube': ['Club name', 'Nombre del club'],
  'Sigla (ex.: REIS)': ['Tag (e.g. KINGS)', 'Sigla (ej.: REYES)'], 'Descrição (opcional)': ['Description (optional)', 'Descripción (opcional)'],
  'FEN da posição': ['Position FEN', 'FEN de la posición'], 'Copiar FEN': ['Copy FEN', 'Copiar FEN'],
  // Textos que aparecem durante o jogo
  'Sua vez!': ['Your turn!', '¡Tu turno!'], 'Aguardando o oponente...': ['Waiting for the opponent...', 'Esperando al oponente...'],
  'Aguardando o oponente entrar...': ['Waiting for the opponent to join...', 'Esperando que entre el oponente...'], 'Bot pensando... 🤔': ['Bot thinking... 🤔', 'Bot pensando... 🤔'],
  'Xeque-mate! Você venceu! 🏆': ['Checkmate! You won! 🏆', '¡Jaque mate! ¡Ganaste! 🏆'], 'Empate por afogamento.': ['Draw by stalemate.', 'Tablas por ahogado.'],
  'Empate por repetição de posição.': ['Draw by repetition.', 'Tablas por repetición.'], 'Empate por material insuficiente.': ['Draw by insufficient material.', 'Tablas por material insuficiente.'],
  'Empate.': ['Draw.', 'Tablas.'], 'Resolvido! Muito bem! ✅': ['Solved! Well done! ✅', '¡Resuelto! ¡Muy bien! ✅'],
  'Não é esse lance. Tente de novo! ❌': ['That is not the move. Try again! ❌', 'Esa no es la jugada. ¡Intenta de nuevo! ❌'], 'Você': ['You', 'Tú'],
  'Defesa': ['Defense', 'Defensa'], '📖 Livro de aberturas': ['📖 Opening book', '📖 Libro de aperturas'], 'Errou! ❌': ['Wrong! ❌', '¡Fallaste! ❌'],
  'Jogar agora': ['Play now', 'Jugar ahora'], 'Depois': ['Later', 'Después'], 'Sim': ['Yes', 'Sí'], 'Não': ['No', 'No'],
  'Jogar de novo': ['Play again', 'Jugar de nuevo'], 'Voltar': ['Back', 'Volver'], 'Desistir': ['Resign', 'Rendirse'], 'Continuar jogando': ['Keep playing', 'Seguir jugando'],
  'Aceitar': ['Accept', 'Aceptar'], 'Recusar': ['Decline', 'Rechazar'], '↻ Tentar de novo': ['↻ Try again', '↻ Intentar de nuevo'], '↻ Recomeçar': ['↻ Restart', '↻ Reiniciar'],
  '📖 O livro responde...': ['📖 The book replies...', '📖 El libro responde...'], 'Boa! Agora a defesa responde...': ['Nice! Now the defense replies...', '¡Bien! Ahora responde la defensa...'],
};

// Regras para textos que têm nomes/números no meio
const REGRAS = [
  [/^Vez das brancas\.(.*)$/, ['White to move.$1', 'Juegan las blancas.$1']],
  [/^Vez das pretas\.(.*)$/, ['Black to move.$1', 'Juegan las negras.$1']],
  [/ Xeque!/g, [' Check!', ' ¡Jaque!']],
  [/^Você joga de brancas\.(.*)$/, ['You play White.$1', 'Juegas con blancas.$1']],
  [/^Você joga de pretas\.(.*)$/, ['You play Black.$1', 'Juegas con negras.$1']],
  [/^Brancas jogam e dão mate em (\d+)\.$/, ['White to play and mate in $1.', 'Juegan blancas y dan mate en $1.']],
  [/^Pretas jogam e dão mate em (\d+)\.$/, ['Black to play and mate in $1.', 'Juegan negras y dan mate en $1.']],
  [/^Xeque-mate! (.+) venceu\.$/, ['Checkmate! $1 won.', '¡Jaque mate! Ganó $1.']],
  [/^Xeque-mate! (Brancas|Pretas) venceram\. 🏆$/, ['Checkmate! $1 won. 🏆', '¡Jaque mate! Ganaron las $1. 🏆']],
  [/^Problema (\d+) de (\d+): (.*)$/, ['Puzzle $1 of $2: $3', 'Problema $1 de $2: $3']],
  [/^(\d+) de (\d+) resolvidos$/, ['$1 of $2 solved', '$1 de $2 resueltos']],
  [/^Sala (\w+) · Você joga de brancas(.*)$/, ['Room $1 · You play White$2', 'Sala $1 · Juegas con blancas$2']],
  [/^Sala (\w+) · Você joga de pretas(.*)$/, ['Room $1 · You play Black$2', 'Sala $1 · Juegas con negras$2']],
  [/^🤖 Bot \(nível (\d+)\)$/, ['🤖 Bot (level $1)', '🤖 Bot (nivel $1)']],
  [/^Sua vez! Qual é o próximo lance da (.+)\? \((\d+)º lance\)$/, ['Your turn! What is the next move of the $1? (move $2)', '¡Tu turno! ¿Cuál es la siguiente jugada de la $1? (jugada $2)']],
  [/^Seu ELO \((\d+)\) não está dentro do requisito deste torneio\.$/, ['Your ELO ($1) does not meet this tournament\'s requirement.', 'Tu ELO ($1) no cumple el requisito de este torneo.']],
  [/^Olá de novo, (.+)! 👋$/, ['Welcome back, $1! 👋', '¡Hola de nuevo, $1! 👋']],
  [/ 🎯 Bot nível (\d+)\. Entre na sua conta para o bot seguir o seu ELO\./, [' 🎯 Bot level $1. Log in so the bot follows your ELO.', ' 🎯 Bot nivel $1. Entra a tu cuenta para que el bot siga tu ELO.']],
  [/ 🎯 Bot nível (\d+), escolhido pelo seu ELO \((\d+)\)\./, [' 🎯 Bot level $1, chosen by your ELO ($2).', ' 🎯 Bot nivel $1, elegido por tu ELO ($2).']],
  [/^Mate em (\d+) · resolva para manter a sequência$/, ['Mate in $1 · solve it to keep your streak', 'Mate en $1 · resuélvelo para mantener la racha']],
  [/^(.+) · Dois jogadores no mesmo aparelho\. O tabuleiro gira a cada jogada\.$/, ['$1 · Two players on the same device. The board flips every move.', '$1 · Dos jugadores en el mismo dispositivo. El tablero gira en cada jugada.']],
  [/^Dois jogadores no mesmo aparelho\. O tabuleiro gira a cada jogada\.$/, ['Two players on the same device. The board flips every move.', 'Dos jugadores en el mismo dispositivo. El tablero gira en cada jugada.']],
  [/^Xeques: /, ['Checks: ', 'Jaques: ']],
  [/  ·  Xeques: /, ['  ·  Checks: ', '  ·  Jaques: ']],
];

export const IDIOMAS = { pt: 'Português', en: 'English', es: 'Español' };
let idx = -1; // 0 = inglês, 1 = espanhol

export function traduzir(texto) {
  if (idx < 0 || !texto) return texto;
  const limpo = texto.trim();
  if (!limpo) return texto;
  if (limpo.startsWith('🔒 ')) { const resto = traduzir(limpo.slice(3)); return resto === limpo.slice(3) ? texto : texto.replace(limpo, '🔒 ' + resto); }
  const t = T[limpo];
  if (t) return texto.replace(limpo, t[idx]);
  let r = limpo;
  for (const [re, tr] of REGRAS) r = r.replace(re, tr[idx]);
  return r === limpo ? texto : texto.replace(limpo, r);
}

const ATRIBUTOS = ['placeholder', 'title', 'aria-label'];
function traduzirNo(no) {
  if (no.nodeType === Node.TEXT_NODE) {
    if (no.parentElement?.closest('script, style, .chat-msgs, .dm-msgs, [data-sem-traducao]')) return;
    const novo = traduzir(no.nodeValue);
    if (novo !== no.nodeValue) no.nodeValue = novo;
    return;
  }
  if (no.nodeType !== Node.ELEMENT_NODE) return;
  for (const a of ATRIBUTOS) {
    const v = no.getAttribute?.(a);
    if (v) {
      const novo = traduzir(v);
      if (novo !== v) no.setAttribute(a, novo);
    }
  }
  for (const filho of no.childNodes) traduzirNo(filho);
}

export function iniciarIdioma(lingua) {
  idx = lingua === 'en' ? 0 : lingua === 'es' ? 1 : -1;
  document.documentElement.lang = lingua === 'en' ? 'en' : lingua === 'es' ? 'es' : 'pt-BR';
  if (idx < 0) return;
  traduzirNo(document.body);
  // Tudo o que o site escrever depois também é traduzido
  new MutationObserver((mudancas) => {
    for (const m of mudancas) {
      if (m.type === 'characterData') traduzirNo(m.target);
      else if (m.type === 'attributes') traduzirNo(m.target);
      else for (const n of m.addedNodes) traduzirNo(n);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
}
