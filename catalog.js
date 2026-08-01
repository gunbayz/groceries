// Seed catalog. Users can add / edit / remove items; overrides live in localStorage.
export const SEED_CATALOG = [
  {
    id: "produce",
    name: "Produce",
    emoji: "🥬",
    tint: "#34C759",
    items: [
      ["🍎", "Apples"], ["🍌", "Bananas"], ["🍊", "Oranges"], ["🍋", "Lemons"],
      ["🍏", "Green apples"], ["🍐", "Pears"], ["🍇", "Grapes"], ["🍓", "Strawberries"],
      ["🫐", "Blueberries"], ["🍒", "Cherries"], ["🍑", "Peaches"], ["🥭", "Mango"],
      ["🍍", "Pineapple"], ["🥝", "Kiwi"], ["🍉", "Watermelon"], ["🍈", "Melon"],
      ["🥑", "Avocado"], ["🍅", "Tomatoes"], ["🥒", "Cucumber"], ["🥕", "Carrots"],
      ["🥔", "Potatoes"], ["🍠", "Sweet potato"], ["🧅", "Onions"], ["🧄", "Garlic"],
      ["🫑", "Bell peppers"], ["🌶️", "Chili peppers"], ["🥦", "Broccoli"], ["🥬", "Lettuce"],
      ["🥬", "Spinach"], ["🍄", "Mushrooms"], ["🌽", "Corn"], ["🫛", "Peas"],
      ["🫚", "Ginger"], ["🌿", "Fresh herbs"], ["🥗", "Salad mix"], ["🍆", "Eggplant"],
      ["🥥", "Coconut"], ["🫒", "Olives"]
    ]
  },
  {
    id: "dairy",
    name: "Dairy & Eggs",
    emoji: "🥛",
    tint: "#5AC8FA",
    items: [
      ["🥛", "Milk"], ["🧈", "Butter"], ["🧀", "Cheese"], ["🫕", "Cream cheese"],
      ["🥚", "Eggs"], ["🍦", "Ice cream"], ["🥣", "Yogurt"], ["🍶", "Cream"],
      ["🧊", "Sour cream"], ["🥛", "Oat milk"], ["🌰", "Almond milk"], ["🧀", "Parmesan"],
      ["🧀", "Feta"], ["🍮", "Pudding"]
    ]
  },
  {
    id: "meat",
    name: "Meat & Seafood",
    emoji: "🥩",
    tint: "#FF3B30",
    items: [
      ["🍗", "Chicken"], ["🥩", "Beef"], ["🥓", "Bacon"], ["🍖", "Pork"],
      ["🐟", "Fish"], ["🍤", "Shrimp"], ["🐠", "Salmon"], ["🦑", "Calamari"],
      ["🦪", "Oysters"], ["🌭", "Sausages"], ["🥓", "Ham"], ["🦃", "Turkey"],
      ["🥫", "Canned tuna"], ["🍢", "Meatballs"]
    ]
  },
  {
    id: "bakery",
    name: "Bakery",
    emoji: "🥖",
    tint: "#FF9500",
    items: [
      ["🍞", "Bread"], ["🥖", "Baguette"], ["🥐", "Croissants"], ["🥯", "Bagels"],
      ["🫓", "Pita / flatbread"], ["🧇", "Waffles"], ["🥞", "Pancake mix"], ["🍰", "Cake"],
      ["🧁", "Muffins"], ["🍪", "Cookies"], ["🥧", "Pie"], ["🌮", "Tortillas"],
      ["🍩", "Donuts"], ["🥨", "Pretzels"]
    ]
  },
  {
    id: "pantry",
    name: "Pantry",
    emoji: "🥫",
    tint: "#AF52DE",
    items: [
      ["🍚", "Rice"], ["🍝", "Pasta"], ["🌾", "Flour"], ["🧂", "Salt"],
      ["🫙", "Sugar"], ["🌶️", "Pepper"], ["🫗", "Olive oil"], ["🧴", "Cooking oil"],
      ["🍯", "Honey"], ["🥜", "Peanut butter"], ["🍓", "Jam"], ["🥫", "Canned beans"],
      ["🥫", "Canned tomatoes"], ["🍲", "Soup"], ["🧄", "Spices"], ["🍜", "Noodles"],
      ["🌰", "Nuts"], ["🫘", "Lentils"], ["🥣", "Cereal"], ["🌾", "Oats"],
      ["🍫", "Baking chocolate"], ["🧁", "Baking powder"], ["🍶", "Vinegar"], ["🥫", "Stock / broth"],
      ["🍅", "Ketchup"], ["🌭", "Mustard"], ["🥚", "Mayonnaise"], ["🍜", "Soy sauce"],
      ["🌶️", "Hot sauce"], ["🫙", "Pickles"]
    ]
  },
  {
    id: "frozen",
    name: "Frozen",
    emoji: "🧊",
    tint: "#007AFF",
    items: [
      ["🍕", "Frozen pizza"], ["🍟", "Fries"], ["🥟", "Dumplings"], ["🫛", "Frozen veg"],
      ["🍓", "Frozen fruit"], ["🍦", "Frozen dessert"], ["🐟", "Frozen fish"], ["🧊", "Ice"],
      ["🥧", "Frozen meals"]
    ]
  },
  {
    id: "snacks",
    name: "Snacks & Sweets",
    emoji: "🍿",
    tint: "#FF2D55",
    items: [
      ["🍿", "Popcorn"], ["🥔", "Chips"], ["🍫", "Chocolate"], ["🍬", "Candy"],
      ["🍪", "Biscuits"], ["🥜", "Trail mix"], ["🍮", "Snack cups"], ["🧃", "Fruit snacks"],
      ["🍡", "Granola bars"], ["🥨", "Crackers"]
    ]
  },
  {
    id: "drinks",
    name: "Drinks",
    emoji: "☕️",
    tint: "#8E8E93",
    items: [
      ["💧", "Water"], ["🥤", "Soda"], ["🧃", "Juice"], ["☕️", "Coffee"],
      ["🍵", "Tea"], ["🍺", "Beer"], ["🍷", "Wine"], ["🥂", "Sparkling"],
      ["🧉", "Energy drink"], ["🥛", "Milkshake mix"], ["🫗", "Kombucha"]
    ]
  },
  {
    id: "household",
    name: "Household",
    emoji: "🧻",
    tint: "#64D2FF",
    items: [
      ["🧻", "Toilet paper"], ["🧼", "Dish soap"], ["🧽", "Sponges"], ["🧴", "Detergent"],
      ["🗑️", "Trash bags"], ["🧯", "Cleaning spray"], ["🧺", "Paper towels"], ["🕯️", "Candles"],
      ["🔋", "Batteries"], ["💡", "Light bulbs"], ["🧊", "Foil / wrap"], ["🥡", "Food containers"]
    ]
  },
  {
    id: "personal",
    name: "Personal Care",
    emoji: "🧴",
    tint: "#FFCC00",
    items: [
      ["🪥", "Toothpaste"], ["🧴", "Shampoo"], ["🧼", "Body wash"], ["🪒", "Razors"],
      ["🧻", "Tissues"], ["💊", "Vitamins"], ["🩹", "Band-aids"], ["🧴", "Lotion"],
      ["🧴", "Deodorant"], ["🧽", "Cotton pads"]
    ]
  },
  {
    id: "baby_pet",
    name: "Baby & Pet",
    emoji: "🐾",
    tint: "#A2845E",
    items: [
      ["🍼", "Baby formula"], ["🧷", "Diapers"], ["🧴", "Baby wipes"], ["🐕", "Dog food"],
      ["🐈", "Cat food"], ["🦴", "Pet treats"], ["🐾", "Cat litter"]
    ]
  }
];

export function seedToCatalog() {
  return SEED_CATALOG.map((c) => ({
    id: c.id,
    name: c.name,
    emoji: c.emoji,
    tint: c.tint,
    items: c.items.map(([emoji, name], i) => ({
      id: `${c.id}-${i}`,
      emoji,
      name
    }))
  }));
}
