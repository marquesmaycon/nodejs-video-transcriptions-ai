import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { formatTimestamp } from "#/modules/chapters/domain/services/timestamp.ts"

describe("formatTimestamp", () => {
  it("formata tempos abaixo de uma hora como mm:ss", () => {
    assert.equal(formatTimestamp(0), "00:00")
    assert.equal(formatTimestamp(9), "00:09")
    assert.equal(formatTimestamp(95), "01:35")
    assert.equal(formatTimestamp(3599), "59:59")
  })

  it("formata tempos a partir de uma hora como h:mm:ss", () => {
    assert.equal(formatTimestamp(3600), "1:00:00")
    assert.equal(formatTimestamp(3725), "1:02:05")
    assert.equal(formatTimestamp(36_000), "10:00:00")
  })

  it("descarta frações e trata negativos como zero", () => {
    assert.equal(formatTimestamp(61.9), "01:01")
    assert.equal(formatTimestamp(-5), "00:00")
  })
})
