// server/extractor/guard.ts
import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'

const blocked = new BlockList()
const V4: Array<[string, number]> = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3],
]
const V6: Array<[string, number]> = [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96]]
for (const [net, bits] of V4) blocked.addSubnet(net, bits, 'ipv4')
for (const [net, bits] of V6) blocked.addSubnet(net, bits, 'ipv6')

export interface Target {
  url: URL
  host: string
  address: string
  port: number
}

function isBlocked(address: string, family: number): boolean {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
  if (mapped) return blocked.check(mapped[1], 'ipv4')
  return blocked.check(address, family === 6 ? 'ipv6' : 'ipv4')
}

export async function resolvePublic(raw: string | URL): Promise<Target> {
  const url = new URL(raw)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol_not_allowed')
  if (url.port && url.port !== '80' && url.port !== '443') throw new Error('port_not_allowed')
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    throw new Error('host_not_allowed')
  }
  const family = isIP(host)
  const addresses = family ? [{ address: host, family }] : await lookup(host, { all: true }).catch(() => [])
  if (addresses.length === 0) throw new Error('dns_failed')
  if (addresses.some((entry) => isBlocked(entry.address, entry.family))) throw new Error('host_not_allowed')
  const port = Number(url.port) || (url.protocol === 'https:' ? 443 : 80)
  return { url, host, address: addresses[0].address, port }
}
