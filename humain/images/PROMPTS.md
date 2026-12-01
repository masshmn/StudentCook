# Prompts des images — 44 ingrédients et 25 plats

Outil utilisé : Gemini (à noter pour la décision Dx et dans le journal).

Les sujets reprennent les noms de `database/seed.sql`. Chaque image est enregistrée dans `originals/ingredients/` ou `originals/recipes/` (ignoré par git), sous le nom indiqué, avec son extension d'origine (`.png`, `.jpg`, `.jpeg` ou `.webp`), par exemple `originals/ingredients/tofu.jpeg`. Lance ensuite `sh convert.sh` : il crée le WebP dans `frontend/img/`, le seul fichier qu'on commite (D12, voir `README.md`).

## Modèles communs

**Ingrédient** (identique pour les 44) :

> Photo culinaire réaliste de **[SUJET]**, seul, centré, vue de trois quarts légèrement plongeante, posé sur un fond uni couleur papier crème (#F6F3EC), lumière naturelle douce venant de la gauche, ombre légère, netteté sur tout le sujet. Sans texte, sans emballage, sans marque, sans logo, sans couverts, sans autre aliment. Format carré 1:1.

**Plat** (identique pour les 25) :

> Photo culinaire réaliste de **[PLAT]**, servi dans une assiette creuse en céramique blanche unie, centrée, vue de trois quarts légèrement plongeante, posée sur un fond uni couleur papier crème (#F6F3EC), lumière naturelle douce venant de la gauche, ombre légère, netteté sur tout le plat. Sans texte, sans marque, sans logo, sans couverts, sans décor autour de l'assiette. Format carré 1:1.

**Conseils**
- Génère une série dans la même conversation : le premier prompt est complet, les suivants commencent par « Même style… » pour garder un rendu homogène.
- Si tu ouvres une nouvelle conversation, recolle d'abord le modèle complet, sinon le rendu dérive.
- Un liquide ou une poudre n'a pas de forme propre : il est présenté dans un contenant blanc uni, sans étiquette (c'est précisé dans son prompt).
- Pour que nos deux séries se ressemblent, joins `tomato.jpeg` au premier prompt de chaque conversation (« même style que cette image »).
- Une fois l'image enregistrée, ouvre `photos.html` pour la voir en grand et en 40 px (taille minimale de D12).

## Répartition (69 images, 6 déjà faites)

| Qui | Images | Reste à faire |
|-----|--------|---------------|
| **Iris** | Ingrédients 1 à 37 (Fruits & Légumes, Épicerie, Frais, Surgelés) | 31 (tomato, carrot, egg, parmesan, tofu, pollock faits) |
| **Mass** | Ingrédients 38 à 44 (Viandes & Poissons, Autres) + les 25 plats | 32 |

---

## Ingrédients — Fruits & Légumes

1. **Tomates** → `tomato`
Photo culinaire réaliste de trois tomates rondes rouges entières, avec leur pédoncule vert, seules, centrées, vue de trois quarts légèrement plongeante, posées sur un fond uni couleur papier crème (#F6F3EC), lumière naturelle douce venant de la gauche, ombre légère, netteté sur tout le sujet. Sans texte, sans emballage, sans marque, sans logo, sans couverts, sans autre aliment. Format carré 1:1.

2. **Oignons** → `onion`
Même style, même fond, même lumière et même cadrage que l'image précédente : deux oignons jaunes entiers avec leur peau dorée, et un demi-oignon coupé montrant ses couches. Sans texte, sans emballage, sans autre aliment. Format carré 1:1.

3. **Ail** → `garlic`
Même style, même fond, même lumière et même cadrage que les images précédentes : une tête d'ail blanche entière et trois gousses détachées posées à côté. Sans texte, sans emballage, sans autre aliment. Format carré 1:1.

4. **Carottes** → `carrot`
Même style, même fond, même lumière et même cadrage que les images précédentes : trois carottes orange entières, crues, avec un peu de fanes vertes. Sans texte, sans emballage, sans autre aliment. Format carré 1:1.

5. **Courgettes** → `zucchini`
Même style, même fond, même lumière et même cadrage que les images précédentes : deux courgettes vertes entières et une rondelle coupée montrant la chair claire. Sans texte, sans emballage, sans autre aliment. Format carré 1:1.

6. **Pommes de terre** → `potato`
Même style, même fond, même lumière et même cadrage que les images précédentes : quatre pommes de terre entières à peau beige, crues, légèrement terreuses. Sans filet, sans texte, sans autre aliment. Format carré 1:1.

7. **Poivrons** → `bell-pepper`
Même style, même fond, même lumière et même cadrage que les images précédentes : trois poivrons entiers, un rouge, un jaune et un vert, avec leur queue. Sans texte, sans emballage, sans autre aliment. Format carré 1:1.

8. **Champignons de Paris** → `mushroom`
Même style, même fond, même lumière et même cadrage que les images précédentes : cinq champignons de Paris blancs entiers et un champignon coupé en deux montrant ses lamelles. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

9. **Bananes** → `banana`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit régime de trois bananes jaunes mûres. Sans autocollant, sans texte, sans autre aliment. Format carré 1:1.

10. **Citrons** → `lemon`
Même style, même fond, même lumière et même cadrage que les images précédentes : deux citrons jaunes entiers et un demi-citron coupé montrant sa pulpe. Sans autocollant, sans texte, sans autre aliment. Format carré 1:1.

11. **Concombre** → `cucumber`
Même style, même fond, même lumière et même cadrage que les images précédentes : un concombre vert entier et quelques rondelles coupées posées à côté. Sans film plastique, sans texte, sans autre aliment. Format carré 1:1.

12. **Salade verte** → `lettuce`
Même style, même fond, même lumière et même cadrage que les images précédentes : une laitue verte entière, feuilles fraîches et légèrement ouvertes. Sans sachet, sans texte, sans autre aliment. Format carré 1:1.

## Ingrédients — Épicerie

13. **Pâtes** → `pasta`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas de pâtes sèches crues de type penne, jaune pâle. Sans paquet, sans texte, sans autre aliment. Format carré 1:1.

14. **Riz** → `rice`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de riz blanc cru à grains longs, quelques grains tombés à côté. Sans paquet, sans texte, sans autre aliment. Format carré 1:1.

15. **Lentilles corail** → `red-lentils`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de lentilles corail crues, orange, quelques lentilles tombées à côté. Sans paquet, sans texte, sans autre aliment. Format carré 1:1.

16. **Pois chiches en conserve** → `chickpeas`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de pois chiches cuits égouttés, beige doré. Sans boîte de conserve, sans texte, sans autre aliment. Format carré 1:1.

17. **Tomates concassées** → `crushed-tomatoes`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de tomates concassées rouges, en morceaux dans leur jus. Sans boîte de conserve, sans texte, sans autre aliment. Format carré 1:1.

18. **Pesto** → `pesto`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de pesto vert au basilic, texture légèrement granuleuse et huileuse. Sans pot, sans texte, sans feuilles de basilic, sans autre aliment. Format carré 1:1.

19. **Thon en conserve** → `tuna`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de thon au naturel émietté, chair rose pâle. Sans boîte de conserve, sans texte, sans autre aliment. Format carré 1:1.

20. **Lait de coco** → `coconut-milk`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de lait de coco blanc et crémeux. Sans boîte, sans noix de coco, sans texte, sans autre aliment. Format carré 1:1.

21. **Huile d'olive** → `olive-oil`
Même style, même fond, même lumière et même cadrage que les images précédentes : une petite carafe en verre transparent sans étiquette remplie d'huile d'olive vert doré. Sans bouteille de marque, sans olives, sans texte, sans autre aliment. Format carré 1:1.

22. **Sauce soja** → `soy-sauce`
Même style, même fond, même lumière et même cadrage que les images précédentes : une petite coupelle en céramique blanche unie remplie de sauce soja brun foncé, surface brillante. Sans bouteille, sans texte, sans autre aliment. Format carré 1:1.

23. **Farine de blé** → `flour`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas de farine de blé blanche, fine, légèrement poudrée autour. Sans paquet, sans épis de blé, sans texte, sans autre aliment. Format carré 1:1.

24. **Curry en poudre** → `curry-powder`
Même style, même fond, même lumière et même cadrage que les images précédentes : une petite coupelle en céramique blanche unie remplie de curry en poudre jaune orangé, un peu de poudre tombée à côté. Sans pot, sans texte, sans autre aliment. Format carré 1:1.

25. **Tortillas de blé** → `tortilla`
Même style, même fond, même lumière et même cadrage que les images précédentes : une pile de trois tortillas de blé souples, beige clair avec quelques marques dorées. Sans sachet, sans garniture, sans texte, sans autre aliment. Format carré 1:1.

## Ingrédients — Frais

26. **Œufs** → `egg`
Même style, même fond, même lumière et même cadrage que les images précédentes : trois œufs de poule entiers à coquille brune, crus. Sans boîte, sans texte, sans autre aliment. Format carré 1:1.

27. **Lait** → `milk`
Même style, même fond, même lumière et même cadrage que les images précédentes : un verre transparent rempli de lait blanc. Sans brique, sans bouteille, sans texte, sans autre aliment. Format carré 1:1.

28. **Beurre** → `butter`
Même style, même fond, même lumière et même cadrage que les images précédentes : une plaquette de beurre jaune pâle déballée, avec une tranche coupée posée à côté. Sans papier d'emballage, sans texte, sans autre aliment. Format carré 1:1.

29. **Crème fraîche** → `creme-fraiche`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit bol en céramique blanche unie rempli de crème fraîche épaisse, blanc ivoire, surface onctueuse. Sans pot, sans texte, sans autre aliment. Format carré 1:1.

30. **Parmesan** → `parmesan`
Même style, même fond, même lumière et même cadrage que les images précédentes : un morceau triangulaire de parmesan affiné avec sa croûte dorée, et quelques copeaux de parmesan posés à côté. Pas de trous dans le fromage. Sans texte, sans emballage, sans autre aliment. Format carré 1:1.

31. **Emmental râpé** → `grated-emmental`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas d'emmental râpé en filaments jaune pâle. Sans sachet, sans râpe, sans texte, sans autre aliment. Format carré 1:1.

32. **Yaourt nature** → `yogurt`
Même style, même fond, même lumière et même cadrage que les images précédentes : un pot en verre transparent sans étiquette rempli de yaourt nature blanc, surface lisse. Sans couvercle, sans cuillère, sans texte, sans autre aliment. Format carré 1:1.

33. **Tofu nature** → `tofu`
Même style, même fond, même lumière et même cadrage que les images précédentes : un bloc rectangulaire de tofu nature ferme, blanc, avec deux cubes de tofu coupés posés à côté, texture légèrement granuleuse visible. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

## Ingrédients — Surgelés

34. **Petits pois surgelés** → `frozen-peas`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas de petits pois verts surgelés, légèrement givrés. Sans sachet, sans texte, sans autre aliment. Format carré 1:1.

35. **Épinards surgelés** → `frozen-spinach`
Même style, même fond, même lumière et même cadrage que les images précédentes : trois palets d'épinards hachés surgelés, vert foncé, légèrement givrés. Sans sachet, sans texte, sans autre aliment. Format carré 1:1.

36. **Poêlée de légumes surgelée** → `frozen-vegetables`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas de légumes en morceaux surgelés (dés de carotte, haricots verts, poivron, brocoli), légèrement givrés. Sans sachet, sans texte, sans autre aliment. Format carré 1:1.

37. **Filets de colin surgelés** → `pollock`
Même style, même fond, même lumière et même cadrage que les images précédentes : deux filets de colin crus, chair blanche, sans peau ni arêtes, légèrement givrés comme des produits surgelés. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

## Ingrédients — Viandes & Poissons

38. **Blanc de poulet** → `chicken-breast`
Même style, même fond, même lumière et même cadrage que les images précédentes : deux blancs de poulet crus, chair rose pâle, sans peau. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

39. **Bœuf haché** → `ground-beef`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas de bœuf haché cru, rouge, texture fine visible. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

40. **Lardons** → `lardons`
Même style, même fond, même lumière et même cadrage que les images précédentes : un petit tas de lardons crus, petits bâtonnets roses et blancs. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

41. **Jambon blanc** → `ham`
Même style, même fond, même lumière et même cadrage que les images précédentes : trois tranches de jambon blanc rose pâle, pliées en éventail. Sans barquette, sans texte, sans autre aliment. Format carré 1:1.

## Ingrédients — Autres

42. **Bouillon cube de légumes** → `stock-cube`
Même style, même fond, même lumière et même cadrage que les images précédentes : deux cubes de bouillon de légumes déballés, couleur beige doré, un des cubes légèrement émietté. Sans papier d'emballage, sans texte, sans autre aliment. Format carré 1:1.

43. **Vin blanc** → `white-wine`
Même style, même fond, même lumière et même cadrage que les images précédentes : un verre à vin transparent à moitié rempli de vin blanc doré pâle. Sans bouteille, sans étiquette, sans texte, sans autre aliment. Format carré 1:1.

44. **Sel** → `salt`
Même style, même fond, même lumière et même cadrage que les images précédentes : une petite coupelle en céramique blanche unie remplie de sel fin blanc, quelques grains tombés à côté. Sans salière, sans paquet, sans texte, sans autre aliment. Format carré 1:1.

---

## Plats (25 recettes)

1. **Pâtes au pesto** → `pesto-pasta`
Photo culinaire réaliste de pâtes penne nappées de pesto vert au basilic, parsemées de copeaux de parmesan, servies dans une assiette creuse en céramique blanche unie, centrée, vue de trois quarts légèrement plongeante, posée sur un fond uni couleur papier crème (#F6F3EC), lumière naturelle douce venant de la gauche, ombre légère, netteté sur tout le plat. Sans texte, sans marque, sans logo, sans couverts, sans décor autour de l'assiette. Format carré 1:1.

2. **Salade de pâtes** → `pasta-salad`
Même style, même assiette, même fond, même lumière et même cadrage que l'image précédente : une salade de pâtes froides avec dés de tomate, dés de concombre et miettes de thon, légèrement huilée. Sans texte, sans couverts, sans décor. Format carré 1:1.

3. **Dahl de lentilles corail** → `red-lentil-dahl`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : un dahl de lentilles corail orange et crémeux au lait de coco, servi à côté d'une portion de riz blanc. Sans texte, sans couverts, sans décor. Format carré 1:1.

4. **Omelette aux champignons** → `mushroom-omelette`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une omelette dorée pliée en deux, garnie de champignons de Paris émincés et d'emmental fondu. Sans texte, sans couverts, sans décor. Format carré 1:1.

5. **Riz cantonais** → `cantonese-rice`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : un riz cantonais sauté avec petits pois, dés de jambon et morceaux d'œuf brouillé. Sans baguettes, sans texte, sans décor. Format carré 1:1.

6. **Pâtes crème, lardons et champignons** → `creamy-bacon-pasta`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : des pâtes nappées de sauce à la crème fraîche avec lardons dorés et champignons de Paris émincés. Sans texte, sans couverts, sans décor. Format carré 1:1.

7. **Curry de pois chiches aux épinards** → `chickpea-spinach-curry`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : un curry de pois chiches et d'épinards dans une sauce tomate et coco orangée, servi à côté d'une portion de riz blanc. Sans texte, sans couverts, sans décor. Format carré 1:1.

8. **Poulet curry coco et riz** → `chicken-coconut-curry`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : des morceaux de blanc de poulet dans une sauce curry coco jaune et crémeuse, servis à côté d'une portion de riz blanc. Sans texte, sans couverts, sans décor. Format carré 1:1.

9. **Hachis parmentier** → `cottage-pie`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une part de hachis parmentier montrant une couche de bœuf haché sous une purée de pommes de terre gratinée et dorée. Sans plat à gratin, sans texte, sans couverts, sans décor. Format carré 1:1.

10. **Gratin de courgettes** → `zucchini-gratin`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une part de gratin de rondelles de courgettes, crème et fromage gratiné doré. Sans plat à gratin, sans texte, sans couverts, sans décor. Format carré 1:1.

11. **Soupe de légumes** → `vegetable-soup`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une soupe de légumes mixée (pommes de terre, carottes, courgettes, oignons), orange pâle et onctueuse, un filet d'huile d'olive en surface. Sans crème, sans pain, sans cuillère, sans texte, sans décor. Format carré 1:1.

12. **Wraps au poulet** → `chicken-wraps`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : deux wraps de tortilla roulés et coupés en biais, garnis de poulet émincé, salade verte, dés de tomate et sauce au yaourt nature blanche. Sans texte, sans papier, sans décor. Format carré 1:1.

13. **Crêpes à la banane** → `banana-crepes`
Même style, même assiette plate, même fond, même lumière et même cadrage que les images précédentes : deux crêpes dorées pliées en quatre, garnies de rondelles de banane. Sans sucre glace, sans sauce chocolat, sans texte, sans couverts, sans décor. Format carré 1:1.

14. **Poêlée de légumes au tofu** → `tofu-stir-fry`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une poêlée de légumes colorés en morceaux avec des cubes de tofu dorés, légèrement laqués à la sauce soja, servie à côté d'une portion de riz blanc. Sans baguettes, sans texte, sans décor. Format carré 1:1.

15. **Colin et pommes vapeur** → `pollock-potatoes`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : un filet de colin blanc cuit, nacré, à côté de pommes de terre vapeur coupées en deux et d'un quartier de citron. Sans texte, sans couverts, sans décor. Format carré 1:1.

16. **Risotto aux champignons** → `mushroom-risotto`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : un risotto crémeux aux champignons de Paris, parsemé de parmesan râpé. Sans texte, sans couverts, sans décor. Format carré 1:1.

17. **Pâtes bolognaise** → `bolognese-pasta`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : des pâtes nappées de sauce bolognaise à la tomate, au bœuf haché et aux petits dés de carotte. Sans fromage, sans texte, sans couverts, sans décor. Format carré 1:1.

18. **Quiche lorraine** → `quiche-lorraine`
Même style, même assiette plate, même fond, même lumière et même cadrage que les images précédentes : une part triangulaire de quiche lorraine à pâte dorée, garniture aux œufs et lardons, dessus légèrement gratiné. Sans moule, sans texte, sans couverts, sans décor. Format carré 1:1.

19. **Shakshuka** → `shakshuka`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une shakshuka, œufs pochés au jaune coulant dans une sauce tomate et poivrons rouge vif. Sans poêle, sans pain, sans texte, sans décor. Format carré 1:1.

20. **Bowl riz et pois chiches** → `chickpea-rice-bowl`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : un bowl composé en sections de riz blanc, pois chiches, carottes râpées et rondelles de concombre, avec un quartier de citron et un filet d'huile d'olive. Sans texte, sans couverts, sans décor. Format carré 1:1.

21. **Steak haché, frites au four et salade** → `steak-fries-salad`
Même style, même assiette plate, même fond, même lumière et même cadrage que les images précédentes : un steak haché grillé, des frites maison cuites au four dorées et un peu de salade verte. Sans ketchup, sans texte, sans couverts, sans décor. Format carré 1:1.

22. **Quesadillas au fromage** → `cheese-quesadillas`
Même style, même assiette plate, même fond, même lumière et même cadrage que les images précédentes : des quesadillas dorées coupées en triangles, emmental fondu qui file sur la tranche, petits dés de poivron et de tomate visibles dans la garniture. Sans sauce, sans texte, sans couverts, sans décor. Format carré 1:1.

23. **Gratin dauphinois** → `gratin-dauphinois`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une part de gratin dauphinois, fines tranches de pommes de terre fondantes à la crème, dessus doré. Sans plat à gratin, sans texte, sans couverts, sans décor. Format carré 1:1.

24. **Salade de riz au thon** → `tuna-rice-salad`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : une salade de riz froide avec miettes de thon, dés de tomate et quartiers d'œuf dur, légèrement huilée. Sans texte, sans couverts, sans décor. Format carré 1:1.

25. **Pâtes aux légumes du soleil** → `summer-vegetable-pasta`
Même style, même assiette, même fond, même lumière et même cadrage que les images précédentes : des pâtes penne avec courgettes, poivrons et tomates poêlés, brillants d'huile d'olive. Sans fromage, sans texte, sans couverts, sans décor. Format carré 1:1.
