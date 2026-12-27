// src/tests/match.test.ts
import { describe, expect, it } from 'vitest'
import { MATCH_THRESHOLD, similarity } from '../../server/market/match'

const S25 = 'Celular Samsung Galaxy S25 Ultra 256gb'

describe('similarity', () => {
  it('reconoce el mismo producto con nombres distintos', () => {
    expect(similarity(S25, 'Samsung Galaxy S25 Ultra (S938 / 256 GB / 12 GB / Titanium Black) [SM-S938BZKJLTL]')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity(S25, 'Smartphone Galaxy S25 Ultra 5G 256GB Titanium Black')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity('Notebook Gamer Victus 15 FB3027LA AMD Ryzen 7 16GB RAM 512GB SSD', 'HP Victus 15-fb3027la Ryzen 7 7445HS 16GB 512GB RTX 4050')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
  })

  it('acepta la oferta de Lider con punto final y color en inglés', () => {
    const context = { brand: 'Samsung', color: 'Black' }
    expect(similarity(S25, 'Samsung Smartphone Galaxy S25 Ultra 5G 256GB Negro.', context, 'Samsung')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity('Galaxy S25 Ultra 256GB Negro', 'Samsung Galaxy S25 Ultra 256GB (Negro).', { color: 'Negro' })).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
  })

  it('rechaza otra capacidad u otro modelo', () => {
    expect(similarity(S25, 'Samsung Galaxy S25 Ultra 512GB Titanium Black')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity(S25, 'Samsung Galaxy S25+ 256GB Silver Shadow')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity(S25, 'Carcasa Transparente Galaxy S25 Ultra')).toBeLessThan(MATCH_THRESHOLD)
  })

  it('compara ropa por modelo', () => {
    const shirt = 'Primera capa manga corta HeatGear hombre negro'
    expect(similarity(shirt, 'Primera capa MC HeatGear hombre Negro')).toBeGreaterThan(0.5)
    expect(similarity(shirt, 'Polera Deportiva Train Essentials Mujer Manga Larga')).toBeLessThan(0.5)
    const ua = { brand: 'Under Armour', color: 'Negro', gender: 'Hombre' }
    expect(similarity('Primera Capa manga corta HeatGear® para hombre', 'UNDER ARMOUR Primera capa MC HeatGear hombre Negro', ua)).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity('Primera Capa manga corta HeatGear® para hombre', 'SPALDING Primera Capa Hombre Manga Corta Negro', ua)).toBeLessThan(MATCH_THRESHOLD)
  })

  it('casos reales de ropa y accesorios', () => {
    const storm = 'CORTAVIENTO HOMBRE DOITE STORM'
    expect(similarity(storm, 'Cortaviento Impermeable Storm Hombre Doite')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity(storm, 'Cortaviento Impermeable Storm Mujer Doite')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity(storm, 'Cortaviento Impermeable Elven Hombre Doite')).toBeLessThan(MATCH_THRESHOLD)
    const mic = 'Micrófono HyperX SoloCast 2 Negro'
    expect(similarity(mic, 'HYPERX Micrófono USB SoloCast 2 Hi-RES')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity(mic, 'HYPERX Microfono Condensador QuadCast 2 USB Negro')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity('Reloj de pulsera Casio Collection F-91 de Cuerpo Color Negro', 'CASIO Reloj Digital Hombre')).toBeLessThan(MATCH_THRESHOLD)
    const shirt = 'Primera capa superior HeatGear Armour Compression Manga Larga Hombre Gris'
    expect(similarity(shirt, 'Primera capa superior HeatGear Armour Compression Manga Larga Hombre Gris Oscuro')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity(shirt, 'UNDER ARMOUR Primera Capa Hombre')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity(shirt, 'Primera capa superior HeatGear Armour Compression Manga Corta Hombre Gris')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity(shirt, 'UNDER ARMOUR Primera capa ColdGear para hombre Gris')).toBeLessThan(MATCH_THRESHOLD)
  })

  it('casos reales de tecnología contra fichas de SoloTodo', () => {
    expect(similarity('Perfume Hombre Eros EDP 100Ml Versace', 'Versace Eros (Eau de Parfum (EDP) / 100 mL)')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity('Perfume Hombre Eros EDP 100Ml Versace', 'Versace Eros (Eau de Parfum (EDP) / 200 mL)')).toBeLessThan(MATCH_THRESHOLD)
    expect(similarity('Audífonos Gaming HyperX Cloud Stinger 2', 'HyperX Cloud Stinger 2 (519T1AA)')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
    expect(similarity('Teclado Kumara 2 K552KR SP Redragon', 'REDRAGON Teclado Kumara 2 K552KR SP')).toBeGreaterThanOrEqual(MATCH_THRESHOLD)
  })
})
