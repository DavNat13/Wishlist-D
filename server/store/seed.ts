// server/store/seed.ts
import type { Item, State } from '../types.js'

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString()
}

function future(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)
}

function item(partial: Partial<Item> & Pick<Item, 'name' | 'price' | 'categoryId'>): Item {
  return {
    id: crypto.randomUUID(), quantity: 1, url: '', image: '', store: '',
    favorite: false, bought: false, boughtAt: null, targetDate: null, notes: '',
    targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown', priceLabel: '', checkWarning: '', priceStats: null,
    sizeSystem: 'none', size: '', productType: 'other', specs: [], tracking: true, checkedAt: null, checkError: '',
    createdAt: daysAgo(0), updatedAt: daysAgo(0),
    ...partial,
  }
}

export function createSeed(): State {
  return {
    version: 4,
    settings: {
      currency: 'CLP',
      monthlyBudget: 150000,
      theme: 'light',
      categories: [
        { id: 'deporte', name: 'Deporte', color: '#34D399', favorite: true, order: 0 },
        { id: 'tecnologia', name: 'Tecnología', color: '#5B8DEF', favorite: false, order: 1 },
        { id: 'informatica', name: 'Informática', color: '#60A5FA', favorite: false, order: 2 },
        { id: 'hogar', name: 'Hogar', color: '#F59E0B', favorite: false, order: 3 },
        { id: 'ropa', name: 'Ropa', color: '#A78BFA', favorite: false, order: 4 },
        { id: 'calzado', name: 'Calzado', color: '#FB923C', favorite: false, order: 5 },
        { id: 'otros', name: 'Otros', color: '#94A3B8', favorite: false, order: 6 },
      ],
    },
    items: [
      item({
        name: 'Zapatillas running Jogflow 100',
        price: 29990,
        categoryId: 'deporte',
        store: 'Decathlon',
        url: 'https://www.decathlon.cl/p/zapatillas-running-hombre-jogflow-100-negro/331903',
        sizeSystem: 'shoe',
        size: '42',
        favorite: true,
        notes: 'Para el trote de los martes y jueves.',
        productType: 'shoes',
        specs: [{ label: 'Uso', value: 'Running' }, { label: 'Color', value: 'Negro' }],
        createdAt: daysAgo(1),
      }),
      item({
        name: 'Polera técnica Kiprun Dry',
        price: 12990,
        categoryId: 'deporte',
        store: 'Decathlon',
        url: 'https://www.decathlon.cl/p/polera-running-hombre-kiprun-dry-negro/327843',
        sizeSystem: 'top',
        size: 'M',
        productType: 'clothing',
        specs: [{ label: 'Color', value: 'Negro' }],
        createdAt: daysAgo(2),
      }),
      item({
        name: 'Pantalón jogger entrenamiento 500',
        price: 19990,
        categoryId: 'deporte',
        store: 'Decathlon',
        url: 'https://www.decathlon.cl/p/pantalon-jogger-hombre-500-negro/309052',
        sizeSystem: 'pants',
        size: '32',
        productType: 'clothing',
        specs: [{ label: 'Color', value: 'Negro' }, { label: 'Corte', value: 'Jogger' }],
        createdAt: daysAgo(3),
      }),
      item({
        name: 'Teclado mecánico Keychron K2',
        price: 74990,
        categoryId: 'tecnologia',
        store: 'AliExpress',
        url: 'https://es.aliexpress.com/item/1005006123456789.html',
        notes: 'Switch brown, layout latinoamérica.',
        createdAt: daysAgo(4),
      }),
      item({
        name: 'SSD NVMe Kingston NV3 1TB',
        price: 64990,
        categoryId: 'tecnologia',
        store: 'PC Factory',
        url: 'https://www.pcfactory.cl/producto/51234-ssd-kingston-nv3-1tb-nvme',
        favorite: true,
        createdAt: daysAgo(5),
      }),
      item({
        name: 'Monitor gamer 27" 165Hz',
        price: 189990,
        categoryId: 'tecnologia',
        store: 'SPDigital',
        url: 'https://www.spdigital.cl/monitor-gamer-27-165hz',
        targetDate: future(40),
        notes: 'Comparar con el de 1440p antes de comprar.',
        createdAt: daysAgo(6),
      }),
      item({
        name: 'Gorra running Dri-FIT',
        price: 24990,
        categoryId: 'deporte',
        store: 'Nike',
        url: 'https://www.nike.cl/t/gorra-dri-fit',
        sizeSystem: 'accessory',
        size: 'Única',
        productType: 'accessory',
        specs: [{ label: 'Color', value: 'Negro' }],
        createdAt: daysAgo(7),
      }),
      item({
        name: 'Mochila trail 15L',
        price: 39990,
        categoryId: 'deporte',
        store: 'Decathlon',
        url: 'https://www.decathlon.cl/p/mochila-trail-15l-negro/336421',
        targetDate: future(15),
        productType: 'accessory',
        specs: [{ label: 'Capacidad', value: '15 L' }, { label: 'Color', value: 'Negro' }],
        createdAt: daysAgo(8),
      }),
      item({
        name: 'Calcetines running x3',
        price: 7990,
        categoryId: 'deporte',
        store: 'Decathlon',
        url: 'https://www.decathlon.cl/p/calcetines-running-x3-negro/310077',
        sizeSystem: 'accessory',
        size: 'Única',
        productType: 'accessory',
        specs: [{ label: 'Tipo', value: 'Running' }, { label: 'Color', value: 'Negro' }],
        bought: true,
        boughtAt: daysAgo(4),
        createdAt: daysAgo(20),
      }),
    ],
  }
}
