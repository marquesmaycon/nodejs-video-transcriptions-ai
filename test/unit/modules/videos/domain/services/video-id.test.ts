import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { videoIdService } from "#/modules/videos/domain/services/video-id.ts"

describe("videoIdService.extractFromUrl", () => {
  it("usa o parâmetro `v` da query string quando presente", () => {
    assert.equal(videoIdService.extractFromUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ")
  })

  it("prioriza o parâmetro `v` sobre o caminho", () => {
    assert.equal(videoIdService.extractFromUrl("https://example.com/videos/outro-id?v=abc123"), "abc123")
  })

  it("usa o último segmento do caminho quando não há parâmetro `v`", () => {
    assert.equal(videoIdService.extractFromUrl("https://example.com/videos/abc123"), "abc123")
  })

  it("ignora barras finais no caminho", () => {
    assert.equal(videoIdService.extractFromUrl("https://vimeo.com/123456789/"), "123456789")
  })

  it("remove a extensão do arquivo", () => {
    assert.equal(videoIdService.extractFromUrl("https://cdn.example.com/media/aula-01.mp4"), "aula-01")
  })

  it("decodifica caracteres codificados no caminho", () => {
    assert.equal(videoIdService.extractFromUrl("https://example.com/media/aula%2001.mp4"), "aula 01")
  })

  it("retorna string vazia quando a URL não tem caminho", () => {
    assert.equal(videoIdService.extractFromUrl("https://example.com"), "")
  })

  it("retorna string vazia para uma URL inválida", () => {
    assert.equal(videoIdService.extractFromUrl("não é uma url"), "")
  })
})
