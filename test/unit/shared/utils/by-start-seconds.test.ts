import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { byStartSeconds } from "#/shared/utils/by-start-seconds.ts"

describe("byStartSeconds", () => {
  it("ordena pelo segundo de início, do menor para o maior", () => {
    const items = [{ start_seconds: 90 }, { start_seconds: 0 }, { start_seconds: 45 }]

    assert.deepEqual(items.sort(byStartSeconds), [{ start_seconds: 0 }, { start_seconds: 45 }, { start_seconds: 90 }])
  })

  it("mantém a ordem original de itens com o mesmo início", () => {
    const items = [
      { start_seconds: 10, id: "a" },
      { start_seconds: 0, id: "b" },
      { start_seconds: 10, id: "c" }
    ]

    assert.deepEqual(
      items.sort(byStartSeconds).map((item) => item.id),
      ["b", "a", "c"]
    )
  })
})
