/* Fallback catalog used when running in static preview mode without the backend API. */
(function () {
  const categories = [
    { id: 'pizza', label: 'Pizza', image: 'assets/images/pizza.jpg' },
    { id: 'burgers', label: 'Burgers', image: 'assets/images/burger.jpg' },
    { id: 'biryani', label: 'Biryani', image: 'assets/images/biryani.jpg' },
    { id: 'indian', label: 'Indian', image: 'assets/images/paneer.jpg' },
    { id: 'chinese', label: 'Chinese', image: 'assets/images/noodles.jpg' },
    { id: 'south-indian', label: 'South Indian', image: 'assets/images/dosa.jpg' },
    { id: 'desserts', label: 'Desserts', image: 'assets/images/dessert.jpg' },
    { id: 'beverages', label: 'Beverages', image: 'assets/images/drink.jpg' }
  ];

  const restaurants = [
    {
      id: 'koramangala-kitchen',
      name: 'Koramangala Kitchen',
      area: 'KORAMANGALA, BENGALURU',
      cuisineLabel: 'North Indian • Bowls',
      description: 'North Indian bowls, made fresh to order.',
      categories: ['indian', 'biryani'],
      rating: 4.7,
      etaMin: 25,
      etaMax: 35,
      deliveryFee: 39,
      pureVeg: false,
      image: 'assets/images/biryani.jpg',
      trending: true,
      bestRated: true,
      sectionTitle: 'Signature bowls'
    },
    {
      id: 'basil-and-brick',
      name: 'Basil & Brick',
      area: 'INDIRANAGAR, BENGALURU',
      cuisineLabel: 'Pizza • Italian',
      description: 'Wood-fired pizzas with homemade sauces and fresh toppings.',
      categories: ['pizza'],
      rating: 4.6,
      etaMin: 30,
      etaMax: 40,
      deliveryFee: 39,
      pureVeg: true,
      image: 'assets/images/paneer-pizza.jpg',
      trending: true,
      bestRated: true,
      sectionTitle: 'Wood-fired pizza'
    },
    {
      id: 'stacked-social',
      name: 'Stacked Social',
      area: 'HSR LAYOUT, BENGALURU',
      cuisineLabel: 'Burgers • Sides',
      description: 'Smashed burgers, toasted buns and house-made sauces.',
      categories: ['burgers'],
      rating: 4.5,
      etaMin: 20,
      etaMax: 30,
      deliveryFee: 39,
      pureVeg: false,
      image: 'assets/images/smash-burger.jpg',
      trending: false,
      bestRated: false,
      sectionTitle: 'Signature burgers'
    },
    {
      id: 'noodle-craft',
      name: 'Noodle Craft',
      area: 'INDIRANAGAR, BENGALURU',
      cuisineLabel: 'Chinese • Wok',
      description: 'High-flame wok noodles and crispy starters. (Demo listing)',
      categories: ['chinese'],
      rating: 4.4,
      etaMin: 22,
      etaMax: 30,
      deliveryFee: 29,
      pureVeg: true,
      image: 'assets/images/noodles.jpg',
      trending: false,
      bestRated: false,
      sectionTitle: 'Wok specials'
    },
    {
      id: 'dakshin-tiffin',
      name: 'Dakshin Tiffin',
      area: 'DOMLUR, BENGALURU',
      cuisineLabel: 'South Indian • Dosa',
      description: 'Crisp ghee roast dosas with coconut chutney and sambar. (Demo listing)',
      categories: ['south-indian'],
      rating: 4.8,
      etaMin: 18,
      etaMax: 25,
      deliveryFee: 25,
      pureVeg: true,
      image: 'assets/images/dosa.jpg',
      trending: false,
      bestRated: true,
      sectionTitle: 'Tiffin favourites'
    },
    {
      id: 'sweet-crumb',
      name: 'Sweet Crumb & Co.',
      area: 'ULSOOR, BENGALURU',
      cuisineLabel: 'Desserts • Beverages',
      description: 'Warm gulab jamun, seasonal desserts, and mango lassi. (Demo listing)',
      categories: ['desserts', 'beverages'],
      rating: 4.6,
      etaMin: 20,
      etaMax: 28,
      deliveryFee: 29,
      pureVeg: true,
      image: 'assets/images/dessert.jpg',
      trending: false,
      bestRated: false,
      sectionTitle: 'Sweets & chilled drinks'
    }
  ];

  const dishes = [
    {
      id: 'paneer-tikka-bowl',
      restaurantId: 'koramangala-kitchen',
      name: 'Paneer Tikka Bowl',
      description: 'Charred paneer, fragrant rice, pickled onions and mint chutney.',
      price: 249,
      veg: true,
      serves: 'Serves 1',
      category: 'indian',
      image: 'assets/images/paneer.jpg',
      recommended: true,
      popular: true,
      addons: [
        { id: 'extra-paneer', label: 'Extra charred paneer', price: 69 },
        { id: 'garlic-raita', label: 'Mint garlic raita', price: 35 },
        { id: 'butter-naan', label: 'Mini butter naan', price: 45 }
      ]
    },
    {
      id: 'butter-chicken-bowl',
      restaurantId: 'koramangala-kitchen',
      name: 'Butter Chicken Bowl',
      description: 'Creamy tomato gravy, tender chicken tikka and jeera rice.',
      price: 319,
      veg: false,
      serves: 'Serves 1',
      category: 'indian',
      image: 'assets/images/butter-chicken.jpg',
      recommended: false,
      popular: true,
      addons: [
        { id: 'extra-gravy', label: 'Extra makhani gravy', price: 49 },
        { id: 'laccha-paratha', label: 'Laccha paratha', price: 55 },
        { id: 'masala-chaas', label: 'Spiced buttermilk', price: 45 }
      ]
    },
    {
      id: 'hyderabadi-biryani',
      restaurantId: 'koramangala-kitchen',
      name: 'Dum Chicken Biryani',
      description: 'Slow-cooked saffron basmati rice layered with aromatic spices.',
      price: 299,
      veg: false,
      serves: 'Serves 1-2',
      category: 'biryani',
      image: 'assets/images/biryani.jpg',
      recommended: true,
      popular: false,
      addons: [
        { id: 'salan', label: 'Mirchi ka salan', price: 29 },
        { id: 'egg-addon', label: 'Boiled masala egg', price: 25 }
      ]
    },
    {
      id: 'paneer-makhani-pizza',
      restaurantId: 'basil-and-brick',
      name: 'Paneer Makhani Pizza',
      description: 'Paneer, mozzarella, basil and smoky makhani sauce.',
      price: 339,
      veg: true,
      serves: '10 inch medium',
      category: 'pizza',
      image: 'assets/images/paneer-pizza.jpg',
      recommended: true,
      popular: true,
      addons: [
        { id: 'cheese-burst', label: 'Extra mozzarella blend', price: 65 },
        { id: 'jalapenos', label: 'Pickled jalapenos', price: 30 },
        { id: 'garlic-dip', label: 'Roasted garlic dip', price: 39 }
      ]
    },
    {
      id: 'margherita-burrata',
      restaurantId: 'basil-and-brick',
      name: 'Classic Margherita',
      description: 'San Marzano tomato base, fresh mozzarella and sweet basil.',
      price: 279,
      veg: true,
      serves: '10 inch medium',
      category: 'pizza',
      image: 'assets/images/pizza.jpg',
      recommended: false,
      popular: false,
      addons: [
        { id: 'chili-oil', label: 'House chili oil', price: 25 },
        { id: 'olives', label: 'Black olives', price: 35 }
      ]
    },
    {
      id: 'classic-smash-burger',
      restaurantId: 'stacked-social',
      name: 'Classic Smash Burger',
      description: 'Double chicken patty, melted cheddar and house sauce on brioche.',
      price: 289,
      veg: false,
      serves: 'Serves 1',
      category: 'burgers',
      image: 'assets/images/smash-burger.jpg',
      recommended: true,
      popular: true,
      addons: [
        { id: 'extra-cheese', label: 'Extra cheddar slice', price: 35 },
        { id: 'peri-fries', label: 'Peri peri fries', price: 79 }
      ]
    },
    {
      id: 'crispy-cheeseburger',
      restaurantId: 'stacked-social',
      name: 'Double Cheddar Burger',
      description: 'Toasted bun, crispy patty, pickles and tangy mustard mayo.',
      price: 259,
      veg: false,
      serves: 'Serves 1',
      category: 'burgers',
      image: 'assets/images/burger.jpg',
      recommended: false,
      popular: false,
      addons: [
        { id: 'iced-tea', label: 'Lemon iced tea', price: 59 },
        { id: 'dip-combo', label: 'Truffle mayo dip', price: 39 }
      ]
    },
    {
      id: 'hakka-noodles',
      restaurantId: 'noodle-craft',
      name: 'Veg Hakka Noodles',
      description: 'Wok-tossed noodles with crisp bell peppers, cabbage and soy garlic.',
      price: 219,
      veg: true,
      serves: 'Serves 1-2',
      category: 'chinese',
      image: 'assets/images/noodles.jpg',
      recommended: false,
      popular: true,
      addons: [
        { id: 'chili-paneer-side', label: 'Crispy tofu side', price: 75 },
        { id: 'schezwan-dip', label: 'House schezwan dip', price: 29 }
      ]
    },
    {
      id: 'masala-dosa',
      restaurantId: 'dakshin-tiffin',
      name: 'Ghee Roast Masala Dosa',
      description: 'Golden crisp dosa filled with spiced potato masala, chutney & sambar.',
      price: 159,
      veg: true,
      serves: 'Serves 1',
      category: 'south-indian',
      image: 'assets/images/dosa.jpg',
      recommended: true,
      popular: false,
      addons: [
        { id: 'extra-ghee', label: 'Extra pure ghee roast', price: 25 },
        { id: 'podi', label: 'Gunpowder podi sprinkle', price: 20 }
      ]
    },
    {
      id: 'gulab-jamun',
      restaurantId: 'sweet-crumb',
      name: 'Warm Gulab Jamun (4 pcs)',
      description: 'Soft khoya dumplings steeped in cardamom saffron syrup.',
      price: 139,
      veg: true,
      serves: '4 pieces',
      category: 'desserts',
      image: 'assets/images/dessert.jpg',
      recommended: false,
      popular: true,
      addons: [
        { id: 'rabri', label: 'Malai rabri scoop', price: 49 }
      ]
    },
    {
      id: 'mango-lassi',
      restaurantId: 'sweet-crumb',
      name: 'Alphonso Mango Lassi',
      description: 'Chilled thick yogurt blended with sweet mango pulp and cardamom.',
      price: 129,
      veg: true,
      serves: '300 ml',
      category: 'beverages',
      image: 'assets/images/drink.jpg',
      recommended: false,
      popular: false,
      addons: [
        { id: 'pistachio', label: 'Crushed pistachio topping', price: 25 }
      ]
    }
  ];

  const coupons = [
    {
      code: 'ZAVO50',
      title: '₹50 off your order',
      subtitle: 'Orders of ₹249 or more',
      minSubtotal: 249,
      type: 'flat',
      value: 50,
      maxDiscount: 50
    },
    {
      code: 'FREEDEL',
      title: 'Free delivery',
      subtitle: 'Orders of ₹199 or more',
      minSubtotal: 199,
      type: 'delivery',
      value: 39,
      maxDiscount: 39
    },
    {
      code: 'WELCOME20',
      title: '20% off up to ₹100',
      subtitle: 'Orders of ₹299 or more',
      minSubtotal: 299,
      type: 'percent',
      value: 20,
      maxDiscount: 100
    }
  ];

  const spiceLevels = ['Mild', 'Medium', 'Spicy'];

  const faqs = [
    {
      q: 'Is this app connected to real restaurants or payments?',
      a: 'No. This is an interactive client-side demo build of the ZAVO Figma design. Restaurants, coupons, OTP, payments, and delivery tracking are simulated locally in your browser.'
    },
    {
      q: 'Where is my cart and order history saved?',
      a: 'Everything is stored locally in your browser using localStorage. You can reset all demo data anytime from Settings.'
    },
    {
      q: 'Which coupon codes work in demo checkout?',
      a: 'Try ZAVO50 (₹50 off on ₹249+), FREEDEL (free delivery on ₹199+), or WELCOME20 (20% off up to ₹100 on ₹299+).'
    },
    {
      q: 'Why does Track Order say DEMO MAP?',
      a: 'No live GPS or maps API is configured. Use the "Advance Demo Status" button on the tracking screen to step through each order milestone.'
    }
  ];

  window.ZavoData = {
    categories,
    restaurants,
    dishes,
    coupons,
    spiceLevels,
    faqs,
    replaceCatalog: (catalog) => {
      if (!catalog) return;
      if (Array.isArray(catalog.categories)) {
        categories.splice(0, categories.length, ...catalog.categories);
      }
      if (Array.isArray(catalog.restaurants)) {
        restaurants.splice(0, restaurants.length, ...catalog.restaurants);
      }
      if (Array.isArray(catalog.dishes)) {
        dishes.splice(0, dishes.length, ...catalog.dishes);
      }
      if (Array.isArray(catalog.coupons)) {
        coupons.splice(0, coupons.length, ...catalog.coupons);
      }
    },
    getRestaurantById: (id) => restaurants.find((r) => r.id === id) || null,
    getDishById: (id) => dishes.find((d) => d.id === id) || null,
    getDishesByRestaurant: (id) => dishes.filter((d) => d.restaurantId === id),
    getCouponByCode: (code) =>
      coupons.find((c) => c.code.toUpperCase() === String(code || '').trim().toUpperCase()) || null
  };
})();
