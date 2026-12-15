const image = (id) => 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=960&q=82';

export const dishes = [
  { slug: 'smash-burger', name: 'Double Smash Burger', category: 'Burgers', price: 28900, image: image('photo-1568901346375-23c9450c58cd'), description: 'Two seared patties, melted cheese and house sauce.' },
  { slug: 'margherita', name: 'Margherita Pizza', category: 'Pizza', price: 32900, image: image('photo-1574071318508-1cdbab80d002'), description: 'Tomato, mozzarella and basil on a crisp crust.' },
  { slug: 'pesto-pasta', name: 'Basil Pesto Pasta', category: 'Bowls', price: 25900, image: image('photo-1473093295043-cdd812d0e601'), description: 'Pasta tossed with basil pesto and shaved Parmesan.' },
  { slug: 'garden-bowl', name: 'Garden Bowl', category: 'Bowls', price: 22900, image: image('photo-1512621776951-a57141f2eefd'), description: 'Seasonal greens, crunchy vegetables and lemon dressing.' },
  { slug: 'berry-pancakes', name: 'Berry Pancakes', category: 'Desserts', price: 19900, image: image('photo-1528207776546-365bb710ee93'), description: 'A stack of fluffy pancakes with berries and syrup.' },
  { slug: 'iced-coffee', name: 'Iced Coffee', category: 'Drinks', price: 13900, image: image('photo-1461023058943-07fcbe16d735'), description: 'Cold coffee poured over ice with chilled milk.' },
  { slug: 'crispy-chicken-burger', name: 'Crispy Chicken Burger', category: 'Burgers', price: 24900, image: image('photo-1606755962773-d324e0a13086'), description: 'Crispy chicken, crunchy slaw and a creamy dressing.' },
  { slug: 'roasted-veggie-pizza', name: 'Roasted Veggie Pizza', category: 'Pizza', price: 34900, image: image('photo-1513104890138-7c749659a591'), description: 'Oven-roasted vegetables, mozzarella and tomato sauce.' },
  { slug: 'creamy-penne', name: 'Creamy Penne', category: 'Pasta', price: 27900, image: image('photo-1555949258-eb67b1ef0ceb'), description: 'Penne in a creamy garlic sauce with herbs.' },
  { slug: 'spaghetti-pomodoro', name: 'Spaghetti Pomodoro', category: 'Pasta', price: 23900, image: image('photo-1551183053-bf91a1d81141'), description: 'Spaghetti tossed with a bright tomato and basil sauce.' },
  { slug: 'chicken-wings', name: 'Sticky Chicken Wings', category: 'Sides', price: 22900, image: image('photo-1527477396000-e27163b481c2'), description: 'Golden chicken wings with a sweet and tangy glaze.' },
  { slug: 'sea-salt-fries', name: 'Sea Salt Fries', category: 'Sides', price: 11900, image: image('photo-1573080496219-bb080dd4f877'), description: 'Crisp golden fries finished with sea salt.' },
  { slug: 'chocolate-brownie', name: 'Chocolate Brownie', category: 'Desserts', price: 14900, image: image('photo-1606313564200-e75d5e30476c'), description: 'A rich, fudgy chocolate brownie.' },
  { slug: 'citrus-cooler', name: 'Citrus Cooler', category: 'Drinks', price: 10900, image: image('photo-1513558161293-cdaf765edfd7'), description: 'A refreshing citrus drink served over ice.' },
];
