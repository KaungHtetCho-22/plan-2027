"""Builds site/foods-data.js: nutrition per 100 g for each ingredient in the meal planner.
Values: USDA National Nutrient Database for Standard Reference, Release 28 (public domain), file ABBREV.txt.
Run: python3 tools/foods.py path/to/ABBREV.txt"""
import sys, json, pathlib
# key: (database number, name shown, kind: s staple, p protein, v vegetable or fruit, o other; what it contains, for people who avoid it)
F = {
"rice":("20451","Cooked jasmine rice","s",""),"brown":("20037","Cooked brown rice","s",""),"sticky":("20055","Cooked sticky rice","s",""),"rnood":("20134","Cooked rice noodles","s",""),"glass":("16082","Dry glass noodles","s",""),"egn":("20410","Cooked egg noodles","s","egg wheat"),"oats":("08120","Dry rolled oats","s","wheat"),"wbread":("18075","Wholewheat bread","s","wheat milk soy"),"roti":("28306","Roti or chapati","s","wheat milk"),"swpot":("11510","Boiled sweet potato","s",""),"potato":("11367","Boiled potato","s",""),"corn":("11168","Boiled corn","s",""),
"chick":("05064","Cooked chicken breast","p","poultry"),"thigh":("05098","Cooked chicken thigh, no skin","p","poultry"),"pork":("10027","Cooked lean pork","p","pork"),"gpork":("10976","Cooked lean minced pork","p","pork"),"beef":("23655","Cooked lean beef","p","beef"),"tilapia":("15262","Cooked white fish","p","fish"),"mack":("15201","Cooked mackerel","p","fish"),"salmon":("15237","Cooked salmon","p","fish"),"tuna":("15121","Tuna in water, drained","p","fish"),"catf":("15235","Cooked catfish","p","fish"),"shrimp":("15271","Cooked shrimp","p","shellfish"),"squid":("15175","Squid","p","shellfish"),"egg":("01129","Egg","p","egg"),"tofu":("16160","Firm tofu","p","soy"),"tempeh":("16114","Tempeh","p","soy"),"chickpea":("16057","Cooked chickpeas","p",""),"lentil":("16070","Cooked lentils","p",""),"mung":("16081","Cooked mung beans","p",""),"soyb":("16109","Boiled soybeans","p","soy"),
"milk":("01077","Milk","p","milk"),"yog":("01117","Plain low-fat yogurt","p","milk"),"greek":("01287","Plain Greek yogurt","p","milk"),"soymilk":("16139","Soy milk with added calcium","p","soy"),
"spin":("11458","Cooked spinach","v",""),"kana":("11969","Cooked Chinese kale","v",""),"mglory":("11504","Cooked morning glory","v",""),"cabb":("11109","Cabbage","v",""),"broc":("11091","Cooked broccoli","v",""),"carrot":("11124","Carrot","v",""),"tom":("11529","Tomato","v",""),"cuc":("11205","Cucumber","v",""),"lbean":("11053","Cooked green beans","v",""),"sprout":("11043","Bean sprouts","v",""),"pump":("11423","Cooked pumpkin","v",""),"mush":("11987","Oyster mushrooms","v",""),"onion":("11282","Onion","v",""),"lett":("11253","Lettuce","v",""),"basil":("02044","Basil leaves","v",""),"cori":("11165","Coriander leaves","v",""),"pepper":("11821","Sweet red pepper","v",""),"eggpl":("11210","Cooked eggplant","v",""),"gpapaya":("09226","Papaya, green","v",""),"avo":("09037","Avocado","v",""),"peas":("11305","Cooked green peas","v",""),
"banana":("09040","Banana","v",""),"guava":("09139","Guava","v",""),"papaya":("09226","Papaya","v",""),"mango":("09176","Mango","v",""),"pine":("09266","Pineapple","v",""),"wmelon":("09326","Watermelon","v",""),"straw":("09316","Strawberries","v",""),"tang":("09218","Tangerine","v",""),"pomelo":("09295","Pomelo","v",""),
"garlic":("11215","Garlic","o",""),"shallot":("11677","Shallot","o",""),"ginger":("11216","Ginger","o",""),"oil":("04044","Cooking oil","o",""),"cmilk":("12118","Coconut milk","o",""),"fsauce":("06179","Fish sauce","o","fish"),"soy":("16123","Soy sauce","o","soy wheat"),"oyster":("06176","Oyster sauce","o","shellfish soy wheat"),"salt":("02047","Salt","o",""),"sugar":("19335","Sugar","o",""),"honey":("19296","Honey","o","honey"),"lime":("09160","Lime juice","o",""),"tamar":("09322","Tamarind pulp","o",""),"peanut":("16390","Roasted peanuts","o","nuts"),"cashew":("12085","Roasted cashews","o","nuts"),"almond":("12061","Almonds","o","nuts"),"sesame":("12023","Sesame seeds","o","sesame"),"chia":("12006","Chia seeds","o",""),"curryp":("02015","Curry powder","o",""),
}
N = [3, 4, 5, 7, 8, 33, 20, 29, 31, 10, 11, 15]  # kcal, protein, fat, carbs, fibre, A, C, folate, B12, calcium, iron, sodium
R = {}
for l in open(sys.argv[1], encoding="latin-1"):
    c = [x.strip("~") for x in l.rstrip("\r\n").split("^")]; R[c[0]] = c
def vals(n, fill=None): return [float(R[n][i] or (R[fill][i] if fill else 0) or 0) for i in N]
out = {}
for k, (n, name, kind, tags) in F.items():
    v = vals(n, "15151" if k == "shrimp" else None)
    out[k] = [name, kind, tags, *[round(x, 2) for x in v]]; print(k, R[n][1], v, file=sys.stderr)
# Curry paste isn't in the database, so it is added up from what goes into it (share by weight)
mix = {"11821": .35, "11677": .28, "11215": .2, "11216": .1, "02047": .07}
out["paste"] = ["Curry paste", "o", "shellfish", *[round(sum(vals(n)[i] * w for n, w in mix.items()), 2) for i in range(12)]]
out["vpaste"] = ["Vegetarian curry paste", "o", "", *out["paste"][3:]]
p = pathlib.Path(__file__).parent.parent / "site/foods-data.js"
p.write_text("// Made by tools/foods.py from USDA Standard Reference 28. Per 100 g: [name, kind, contains, kcal, protein, fat, carbs, fibre, vit A mcg, vit C mg, folate mcg, B12 mcg, calcium mg, iron mg, sodium mg]\nwindow.FOODS = {\n" + ",\n".join(f"{k}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in out.items()) + "\n};\n")
