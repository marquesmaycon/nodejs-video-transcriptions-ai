import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { timestampService } from "#/modules/chapters/domain/services/timestamp.ts"

describe("timestampService.format", () => {
  it("formata tempos abaixo de uma hora como mm:ss", () => {
    assert.equal(timestampService.format(0), "00:00")
    assert.equal(timestampService.format(9), "00:09")
    assert.equal(timestampService.format(95), "01:35")
    assert.equal(timestampService.format(3599), "59:59")
  })

  it("formata tempos a partir de uma hora como h:mm:ss", () => {
    assert.equal(timestampService.format(3600), "1:00:00")
    assert.equal(timestampService.format(3725), "1:02:05")
    assert.equal(timestampService.format(36_000), "10:00:00")
  })

  it("descarta frações e trata negativos como zero", () => {
    assert.equal(timestampService.format(61.9), "01:01")
    assert.equal(timestampService.format(-5), "00:00")
  })
})
