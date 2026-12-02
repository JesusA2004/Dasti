/**
 * Persistencia mínima en archivos JSON (server/data/). Escritura atómica
 * (archivo temporal + rename) para no corromper datos ante un corte.
 * Suficiente para el volumen de una tienda pequeña; si crece, migrar a una BD.
 */
const fs = require('fs')
const path = require('path')
const defaults = require('./defaults')

const DATA_DIR = process.env.STORE_DATA_DIR || path.join(__dirname, '..', 'data')
const CONFIG_FILE = path.join(DATA_DIR, 'store-config.json')
const ORDERS_FILE = path.join(DATA_DIR, 'store-orders.json')

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJson(file, data) {
  ensureDir()
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
  fs.renameSync(tmp, file)
}

function getConfig() {
  const cfg = readJson(CONFIG_FILE, null)
  if (cfg) return cfg
  const initial = JSON.parse(JSON.stringify(defaults))
  writeJson(CONFIG_FILE, initial)
  return initial
}

function saveConfig(cfg) {
  cfg.updatedAt = new Date().toISOString()
  writeJson(CONFIG_FILE, cfg)
  return cfg
}

function getOrders() {
  return readJson(ORDERS_FILE, [])
}

function saveOrder(order) {
  const orders = getOrders()
  const i = orders.findIndex((o) => o.id === order.id)
  if (i >= 0) orders[i] = order
  else orders.unshift(order)
  writeJson(ORDERS_FILE, orders.slice(0, 5000))
  return order
}

function findOrder(id) {
  return getOrders().find((o) => o.id === id) || null
}

module.exports = { getConfig, saveConfig, getOrders, saveOrder, findOrder }
