/* PeakRun Career · Textes de l'histoire, en français et en anglais côte à côte (voir js/49-histoire.js)
   Une scène : t = titre, m = ambiance, l = répliques [qui, français, anglais], c = choix [français, anglais, effet, qui répond, français, anglais].
   Qui : M = l'entraîneuse, R = le rival, A = l'allié, L = la légende, T = le talent, '' = narration. {R} {A} {L} {T} {ev} {D} sont remplacés par les vrais noms. */
const ST_TXT = {
  open_debut: { t: ['Le carnet', 'The notebook'], m: 'nuit', l: [
    ['', 'Un local de course vide, un soir de pluie. Sur la table, un carnet relié, à moitié rempli.', 'An empty running club on a rainy evening. On the table, a bound notebook, half full.'],
    ['M', 'Moi, c\'est Odile. J\'ai couru ces sentiers pendant trente ans. Maintenant, je regarde qui arrive.', 'I\'m Odile. I ran these trails for thirty years. Now I watch who shows up.'],
    ['M', 'Ici, j\'écris une histoire par saison. Jamais la plus rapide : celle qui m\'empêche de dormir.', 'In here I write one story per season. Never the fastest one: the one that keeps me awake.'],
    ['M', '{R}, tout le monde connaît. Toi, personne ne t\'attend.', 'Everyone knows {R}. Nobody is expecting you.'],
    ['M', 'C\'est une excellente place pour commencer.', 'That\'s an excellent place to start.']] },
  open_montee: { t: ['Une marche plus haut', 'One step up'], m: 'aube', l: [
    ['', 'Division {D}. Les dossards sont mieux imprimés, les regards plus froids.', '{D} division. The bibs are better printed, the looks are colder.'],
    ['M', 'Tu as gagné ta place ici. Souviens-toi que tout le monde a gagné la sienne.', 'You earned your place here. Remember that everyone else earned theirs too.'],
    ['R', 'Encore toi ? Parfait. Je commençais à m\'ennuyer.', 'You again? Perfect. I was getting bored.'],
    ['M', 'Les premières courses vont piquer. Compte plutôt les gens que tu rattrapes à la quatrième.', 'The first races will sting. Count the people you catch in the fourth one instead.']] },
  open_chute: { t: ['Repartir de plus bas', 'Starting lower'], m: 'pluie', l: [
    ['', 'Division {D}. Tu connais le chemin. Il a l\'air plus long qu\'avant.', '{D} division. You know the way. It looks longer than before.'],
    ['M', 'Descendre n\'efface rien. Ça montre seulement ce qui a manqué.', 'Going down erases nothing. It only shows what was missing.'],
    ['A', 'Je suis là aussi. On remonte à deux, ou on ne remonte pas.', 'I\'m here too. We climb back together, or not at all.'],
    ['M', '{R} croit que c\'est réglé entre vous. J\'ai laissé la page suivante blanche.', '{R} thinks it\'s settled between you two. I left the next page blank.']] },
  open_legende: { t: ['Le dernier tour', 'The last lap'], m: 'soir', l: [
    ['', '{L} pose un vieux dossard sur la table. Le coin est usé à force d\'être plié.', '{L} lays an old bib on the table. One corner is worn from being folded.'],
    ['L', 'C\'est ma dernière saison. Je voulais que tu l\'apprennes de moi.', 'This is my last season. I wanted you to hear it from me.'],
    ['L', 'Je ne cours plus après le podium. Je cherche à qui laisser ça.', 'I\'m not chasing the podium any more. I\'m looking for someone to leave this to.'],
    ['M', 'La moitié du peloton a appris à courir en suivant {L}. Cette saison, regarde bien où ses pieds se posent.', 'Half this field learned to run by following {L}. This season, watch where those feet land.']] },
  open_titre: { t: ['Le nom sur le mur', 'The name on the wall'], m: 'aube', l: [
    ['M', 'La saison passée, tu as touché le haut du tableau. Cet hiver, les autres ont écrit ton nom sur leur mur.', 'Last season you reached the top of the table. This winter, the others wrote your name on their wall.'],
    ['R', 'J\'ai compté les secondes entre nous. Tout l\'hiver.', 'I counted the seconds between us. All winter.'],
    ['M', 'Chasser, tu sais faire. Maintenant, apprends à être la cible.', 'You know how to hunt. Now learn to be the target.']] },
  open_releve: { t: ['Ceux qui arrivent', 'The ones coming up'], m: 'jour', l: [
    ['', 'Au départ, une nouvelle tête lace ses souliers sans regarder personne : {T}.', 'At the start, a new face ties their shoes without looking at anyone: {T}.'],
    ['T', 'On m\'a dit que c\'était toi qu\'il fallait suivre. J\'ai prévu de faire mieux que suivre.', 'They told me you were the one to follow. I plan to do better than follow.'],
    ['R', 'Tu entends ça ? On vient de prendre dix ans, toi et moi.', 'Hear that? You and I just aged ten years.'],
    ['M', 'Un talent pousse tout le monde vers l\'avant. Même toi. Surtout toi.', 'Talent pushes everyone forward. Even you. Especially you.']] },

  first_good: { t: ['On commence à te voir', 'People are noticing'], m: 'jour', l: [
    ['M', '{ev}. J\'ai relu le classement deux fois pour être sûre que c\'était bien ton nom, aussi haut.', '{ev}. I read the results twice to be sure that was your name, that high up.'],
    ['R', 'Un bon jour, ça arrive à tout le monde. On verra le deuxième.', 'Anyone can have a good day. Let\'s see a second one.']] },
  first_mid: { t: ['Dans le peloton', 'In the pack'], m: 'jour', l: [
    ['M', '{ev} : tu as tenu ta place. Au milieu du peloton, on apprend à courir avec les autres.', '{ev}: you held your place. The middle of the pack is where you learn to run with others.'],
    ['A', 'J\'ai couru derrière toi un bon moment. Ton rythme est facile à suivre. C\'est bon signe.', 'I ran behind you for quite a while. Your pace is easy to follow. That\'s a good sign.']] },
  first_bad: { t: ['Le prix de l\'entrée', 'The price of admission'], m: 'pluie', l: [
    ['M', '{ev} t\'a mordu les mollets. Note ce qui a lâché en premier : les jambes, le souffle ou la tête ?', '{ev} bit you in the calves. Write down what gave out first: legs, lungs or head?'],
    ['A', 'Moi, ma première fois, on démontait l\'arche au-dessus de ma tête. Tu as déjà de l\'avance.', 'My first time, they were taking down the arch as I ran under it. You\'re already ahead.']] },

  ami: { t: ['À deux, c\'est moins long', 'Shorter with company'], m: 'aube', l: [
    ['A', 'Mes entraînements du matin sont interminables. Et si on les partageait ?', 'My morning runs go on forever. What if we shared them?'],
    ['A', 'Je t\'avertis : je parle dans les montées.', 'Fair warning: I talk on the climbs.']],
    c: [['On s\'entraîne ensemble', 'Let\'s train together', 'ami', 'A', 'Parfait. Six heures, à la barrière. J\'apporte les histoires.', 'Perfect. Six o\'clock, at the gate. I\'ll bring the stories.'],
      ['Je garde mes sorties pour moi', 'I\'d rather keep my runs to myself', 'ami_non', 'A', 'Je comprends. La barrière reste ouverte.', 'I get it. The gate stays open.']] },
  talent: { t: ['Des questions plein les poches', 'Pockets full of questions'], m: 'jour', l: [
    ['T', 'Comment tu fais pour ne pas partir trop vite ? Moi, je vois les autres et mes jambes décident.', 'How do you not start too fast? I see the others and my legs decide for me.'],
    ['', '{T} attend ta réponse, un crayon à la main.', '{T} waits for your answer, pencil in hand.']],
    c: [['Compte jusqu\'à cent, puis accélère', 'Count to a hundred, then speed up', 'talent', 'T', 'Jusqu\'à cent. D\'accord. Merci, vraiment.', 'To a hundred. Got it. Thank you, really.'],
      ['Ça, ça se découvre en courant', 'That\'s something you find out by running', 'talent_non', 'T', 'Alors je trouverai. Et je te le montrerai en course.', 'Then I\'ll find out. And I\'ll show you in a race.']] },
  banc: { t: ['Le prochain arbre', 'The next tree'], m: 'soir', l: [
    ['L', 'Viens t\'asseoir deux minutes. Tu cours en regardant la ligne d\'arrivée.', 'Come sit for two minutes. You run with your eyes on the finish line.'],
    ['L', 'Moi, j\'ai gagné en regardant le prochain arbre.', 'I won by looking at the next tree.']],
    c: [['Et après l\'arbre ?', 'And after the tree?', 'banc', 'L', 'Après l\'arbre, il y en a un autre. C\'est tout le secret.', 'After the tree, there\'s another one. That\'s the whole secret.'],
      ['Je vais battre tes records', 'I\'m going to beat your records', 'banc2', 'L', 'J\'espère bien. Je ne les ai pas gardés au chaud pour rien.', 'I certainly hope so. I didn\'t keep them warm for nothing.']] },

  duel_feu: { t: ['Face à face', 'Face to face'], m: 'soir', l: [
    ['R', 'La prochaine course. Toi, moi, et le reste du peloton comme décor.', 'Next race. You, me, and the rest of the field as scenery.'],
    ['R', 'Ou alors tu te caches au milieu. Personne ne dira rien. Sauf moi.', 'Or you can hide in the middle. Nobody will say a word. Except me.']],
    c: [['Je serai devant toi', 'I\'ll be in front of you', 'duel', 'R', 'Enfin. Ne pars pas sans moi.', 'Finally. Don\'t start without me.'],
      ['Je cours ma propre course', 'I run my own race', 'duel_non', 'R', 'Comme tu veux. Ta place au milieu est encore chaude.', 'Suit yourself. Your spot in the middle is still warm.']] },
  duel_glace: { t: ['Une hypothèse', 'A hypothesis'], m: 'soir', l: [
    ['R', 'J\'ai comparé nos temps. Tout se joue dans le dernier tiers.', 'I compared our times. It all comes down to the last third.'],
    ['R', 'Notre prochaine course me dira si j\'ai raison. Tu veux vérifier avec moi ?', 'Our next race will tell me if I\'m right. Want to check it with me?']],
    c: [['Vérifions', 'Let\'s check', 'duel', 'R', 'Bien. Je noterai tes temps de passage.', 'Good. I\'ll write down your splits.'],
      ['Une autre fois', 'Another time', 'duel_non', 'R', 'Dommage. Une donnée de moins.', 'Pity. One less data point.']] },
  duel_soleil: { t: ['Le pari du sac', 'The backpack bet'], m: 'jour', l: [
    ['R', 'J\'ai une idée terrible. À la prochaine course, le deuxième de nous deux porte le sac de l\'autre jusqu\'à l\'arrêt d\'autobus.', 'I have a terrible idea. Next race, whichever of us finishes second carries the other\'s bag to the bus stop.'],
    ['R', 'J\'ai mis des roches dans le mien. Au cas où.', 'I put rocks in mine. Just in case.']],
    c: [['Pari tenu', 'You\'re on', 'duel', 'R', 'Ha ! Va t\'étirer le dos.', 'Ha! Go stretch your back.'],
      ['Garde tes roches', 'Keep your rocks', 'duel_non', 'R', 'Bon. Mais je t\'ai à l\'œil. Les roches aussi.', 'Fine. But I\'m watching you. So are the rocks.']] },
  duelw_feu: { t: ['Une fois', 'Once'], m: 'aube', l: [
    ['R', 'Une fois. Savoure.', 'Once. Enjoy it.'],
    ['M', 'Tu as vu ses mains ? Elles tremblaient. Maintenant, {R} court avec toi dans la tête.', 'Did you see those hands? They were shaking. Now {R} runs with you in mind.']] },
  duell_feu: { t: ['Le décor', 'The scenery'], m: 'pluie', l: [
    ['R', 'Je te l\'avais dit. Le décor.', 'I told you. Scenery.'],
    ['M', 'Tu y penses encore. C\'est exactement ce qu\'il faut. Ne le gaspille pas.', 'You\'re still thinking about it. That\'s exactly right. Don\'t waste it.']] },
  duelw_glace: { t: ['Erreur de calcul', 'Miscalculation'], m: 'aube', l: [
    ['R', 'Mon calcul était faux. Il va falloir tout reprendre.', 'My numbers were wrong. I\'ll have to start over.'],
    ['R', 'Merci. Je déteste ça, mais merci.', 'Thank you. I hate it, but thank you.']] },
  duell_glace: { t: ['Comme prévu', 'As predicted'], m: 'pluie', l: [
    ['R', 'Comme prévu : le dernier tiers.', 'As predicted: the last third.'],
    ['M', 'Quand quelqu\'un te donne la réponse, prends-la. Travaille ton dernier tiers.', 'When someone hands you the answer, take it. Work on your last third.']] },
  duelw_soleil: { t: ['Le sac de roches', 'The bag of rocks'], m: 'jour', l: [
    ['', '{R} avance vers l\'arrêt d\'autobus, les genoux pliés sous ton sac.', '{R} heads for the bus stop, knees bending under your bag.'],
    ['R', 'Attends. Tu avais mis des roches toi aussi ?', 'Wait. You put rocks in yours too?']] },
  duell_soleil: { t: ['Le sac de roches', 'The bag of rocks'], m: 'jour', l: [
    ['R', 'Doucement avec mon sac, il est précieux. Enfin, il est lourd.', 'Careful with my bag, it\'s precious. Well, it\'s heavy.'],
    ['R', 'On remet ça ? J\'ai trouvé une plus grosse roche.', 'Again sometime? I found a bigger rock.']] },

  learn_grimpeur: { t: ['Dix montées à l\'aube', 'Ten climbs at dawn'], m: 'aube', l: [
    ['M', 'J\'ai croisé {R} dans la grande côte, à l\'aube. Dix montées de suite.', 'I saw {R} on the big hill at dawn. Ten climbs in a row.'],
    ['M', '{R} a compris où tu prenais de l\'avance. Tu ne seras plus tranquille quand ça grimpe.', '{R} figured out where you were pulling ahead. The climbs won\'t be yours alone any more.']] },
  learn_finisseur: { t: ['Finir vite', 'Finishing fast'], m: 'soir', l: [
    ['M', '{R} s\'entraîne à finir : les derniers kilomètres plus vite que tous les autres.', '{R} is training to finish: the last kilometres faster than all the others.'],
    ['M', 'Tu comptais sur ta fin de course ? Garde une réserve de plus.', 'Were you counting on your finish? Keep a little more in reserve.']] },
  learn_partant: { t: ['Le premier virage', 'The first corner'], m: 'jour', l: [
    ['M', '{R} part maintenant comme si l\'arrivée était au premier virage.', '{R} now starts as if the finish were at the first corner.'],
    ['M', 'Ne suis pas. Ou suis, mais décide-le avant le départ.', 'Don\'t follow. Or do, but decide before the start.']] },
  learn_regulier: { t: ['Comme une horloge', 'Like clockwork'], m: 'soir', l: [
    ['M', '{R} ne court plus contre les autres. Chaque kilomètre au même temps, à la seconde.', '{R} isn\'t racing the others any more. Every kilometre in the same time, to the second.'],
    ['M', 'Pour passer devant, il faudra tenir. Pas attaquer.', 'To get in front, you\'ll have to hold on. Not attack.']] },

  mid_good: { t: ['À mi-chemin, en haut', 'Halfway, near the top'], m: 'soir', l: [
    ['M', 'La moitié de la saison, et ton nom est dans les cinq premiers. Le carnet se remplit vite.', 'Half the season, and your name is in the top five. The notebook is filling up fast.'],
    ['L', 'Quand tout va bien, dors davantage. Personne ne me l\'a dit à temps.', 'When everything is going well, sleep more. Nobody told me in time.']] },
  mid_bad: { t: ['À mi-chemin', 'Halfway'], m: 'pluie', l: [
    ['M', 'La moitié est courue. Le classement dit une chose. Tes temps en disent peut-être une autre : regarde les deux.', 'Half of it is run. The table says one thing. Your times may say another: look at both.'],
    ['A', 'Il reste une moitié. C\'est énorme, une moitié.', 'There\'s half left. Half is huge.']] },
  final_good: { t: ['La dernière page', 'The last page'], m: 'soir', l: [
    ['M', 'La finale approche. Trois places comptent, et tu en tiens une.', 'The final is coming. Three places matter, and you hold one of them.'],
    ['R', 'Je serai juste là. Écoute mes pas.', 'I\'ll be right there. Listen for my footsteps.'],
    ['M', 'J\'ai déjà écrit la fin. Il me manque le dernier mot.', 'I\'ve already written the ending. I\'m missing the last word.']] },
  final_mid: { t: ['La dernière image', 'The last picture'], m: 'soir', l: [
    ['M', 'La finale approche. On se souvient d\'une saison par sa dernière image.', 'The final is coming. People remember a season by its last picture.'],
    ['A', 'Alors on finit fort ?', 'So we finish strong?']] },

  end_win: { t: ['Ton nom en haut', 'Your name at the top'], m: 'aube', l: [
    ['M', 'Première place. J\'ai écrit ton nom, puis je suis restée un moment à le regarder.', 'First place. I wrote your name, then sat looking at it for a while.'],
    ['R', 'Profite de l\'hiver. Moi, je n\'en prends pas.', 'Enjoy the winter. I\'m not taking one.']] },
  end_up: { t: ['La montée', 'Moving up'], m: 'aube', l: [
    ['M', 'Tu montes. Tu n\'as pas gagné toutes les courses. Tu as fini celles qui te faisaient peur.', 'You\'re moving up. You didn\'t win every race. You finished the ones that scared you.'],
    ['A', 'Je te l\'avais dit ! Bon, je l\'avais pensé très fort.', 'I told you so! Well, I thought it very loudly.']] },
  end_stay: { t: ['Page tournée', 'Page turned'], m: 'soir', l: [
    ['M', 'On reste ici une saison de plus. Un arbre ne pousse pas plus vite quand on le fixe.', 'We\'re staying here one more season. A tree doesn\'t grow faster when you stare at it.'],
    ['R', 'Même heure, même départ ?', 'Same time, same start?']] },
  end_down: { t: ['La marche', 'The step down'], m: 'pluie', l: [
    ['M', 'On descend d\'une division. J\'ai vu bien des gens s\'arrêter ici.', 'We\'re dropping a division. I\'ve seen plenty of people stop right here.'],
    ['M', 'Mes plus belles pages parlent des autres.', 'My best pages are about the others.']] },
  coda_legende: { t: ['Le coin usé', 'The worn corner'], m: 'nuit', l: [
    ['L', 'Voilà. C\'était la dernière.', 'There. That was the last one.'],
    ['', '{L} te tend le dossard au coin usé.', '{L} hands you the bib with the worn corner.'],
    ['L', 'Ne le porte pas. Accroche-le où tu le verras, les matins difficiles.', 'Don\'t wear it. Hang it where you\'ll see it on the hard mornings.']] },
  coda_releve_w: { t: ['Ton dos', 'Your back'], m: 'soir', l: [
    ['T', 'J\'ai passé la saison à regarder ton dos. Je pourrais le dessiner.', 'I spent the season looking at your back. I could draw it.'],
    ['T', 'L\'an prochain, c\'est toi qui dessines.', 'Next year, you do the drawing.']] },
  coda_releve_l: { t: ['Devant', 'In front'], m: 'soir', l: [
    ['T', 'Merci d\'avoir montré le chemin. Je vais continuer devant, si ça ne te dérange pas.', 'Thanks for showing the way. I\'ll carry on in front, if you don\'t mind.'],
    ['M', 'Et toi, ça te dérange ? Bien. C\'est ce que je voulais entendre.', 'And do you mind? Good. That\'s what I wanted to hear.']] },
  adieu: { t: ['Une chaise vide', 'An empty chair'], m: 'nuit', l: [
    ['M', '{X} prend sa retraite. Pas de discours : un café, une poignée de main, et ses souliers laissés près de la porte.', '{X} is retiring. No speech: a coffee, a handshake, and a pair of shoes left by the door.'],
    ['M', 'Il y aura quelqu\'un d\'autre. Il y a toujours quelqu\'un d\'autre. Mais pas tout de suite.', 'There will be someone else. There always is. Just not right away.']] },
  newriv: { t: ['Un autre nom', 'Another name'], m: 'jour', l: [
    ['M', 'Retiens ce nom : {R}. Je l\'ai écrit deux fois dans la marge.', 'Remember this name: {R}. I wrote it twice in the margin.'],
    ['R', 'On m\'a beaucoup parlé de toi. J\'attends de voir.', 'I\'ve heard a lot about you. I\'ll wait and see.']] }
};
// en course : au départ, quand tu passes devant, quand ce coureur te repasse
const ST_RACE = {
  feu: [['Essaie de suivre.', 'Try to keep up.'], ['Pas pour longtemps !', 'Not for long!'], ['Tu ralentis ?', 'Slowing down?']],
  glace: [['Bonne course. Vraiment.', 'Have a good race. Really.'], ['Noté.', 'Noted.'], ['Comme prévu.', 'As predicted.']],
  soleil: [['On se voit en haut !', 'See you at the top!'], ['Hé ! Attends mes roches !', 'Hey! Wait for my rocks!'], ['Coucou !', 'Hello there!']],
  A: [['On y va !', 'Here we go!'], ['Vas-y, ne m\'attends pas !', 'Go on, don\'t wait for me!'], ['Accroche-toi à moi !', 'Hang on to me!']],
  L: [['Regarde le prochain arbre.', 'Look at the next tree.'], ['Belle foulée.', 'Nice stride.'], ['Encore un arbre.', 'One more tree.']],
  T: [['Cette fois, je compte !', 'This time I\'m counting!'], ['Comment tu fais ça ?', 'How do you do that?'], ['J\'ai compté jusqu\'à cent !', 'I counted to a hundred!']]
};
const ST_UI = {
  M: ['Odile, entraîneuse', 'Odile, coach'], R: ['Rival', 'Rival'], A: ['Allié', 'Ally'], L: ['Légende', 'Legend'], T: ['Talent', 'Rising talent'],
  feu: ['Bouillant', 'Fiery'], glace: ['Méthodique', 'Methodical'], soleil: ['Taquin', 'Playful'],
  book: ['Le carnet d\'Odile', 'Odile\'s notebook'], read: ['Lire la suite', 'Read on'], open: ['Ouvrir le carnet', 'Open the notebook'], next: ['Suite', 'Next'], skip: ['Passer', 'Skip'], close: ['Fermer', 'Close'], chap: ['Chapitre {n}', 'Chapter {n}'], season: ['Saison {n}', 'Season {n}'],
  hook: ['La suite s\'écrira en chemin, une case à la fois.', 'The next page gets written along the way, one step at a time.'], hookduel: ['Duel contre {R} à la prochaine épreuve.', 'Duel against {R} at your next event.'], neu: ['Une nouvelle page t\'attend dans le carnet.', 'A new page is waiting in the notebook.'],
  rel: [['Tension', 'Tension'], ['À suivre', 'To be continued'], ['Respect', 'Respect'], ['Complicité', 'Friendship']], h2h: ['Cette saison : {w} fois devant, {l} fois derrière', 'This season: ahead {w} times, behind {l} times'], never: ['Pas encore de duel cette saison', 'No duel yet this season'],
  lv: ['Niveau', 'Level'], me: ['toi', 'you'], pages: ['Pages déjà lues', 'Pages you\'ve read'], who: ['Les personnages', 'The characters'], none: ['Aucune page pour l\'instant.', 'No pages yet.'], strong: ['Point fort : {a}', 'Strength: {a}'],
  ev_learn: ['{R} change sa façon de courir : {a}.', '{R} is changing how they run: {a}.'], ev_up: ['{R} s\'entraîne plus fort depuis que tu passes devant.', '{R} has been training harder since you got in front.'], ev_calm: ['{R} se repose un peu sur son avance.', '{R} is easing off with that lead.'], bonus: ['Entraînement à deux', 'Training together']
};
