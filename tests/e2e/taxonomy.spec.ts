import { admin, expect, test } from "./support"

const KINDS = [
  { kind: "categories", one: "Category" },
  { kind: "tags", one: "Tag" },
] as const

for (const { kind, one } of KINDS) {
  test(`a seller creates and renames one of the ${kind} (TAXONOMY-1, TAXONOMY-2)`, async ({
    sellerPage: page,
    workspace,
  }) => {
    const row = page.getByRole("row", { name: workspace.tag })

    await page.goto(`/en/admin/${kind}`)
    await page.getByRole("button", { name: `New ${one}` }).click()
    await page.locator("[name=name]").fill(`${workspace.tag} Ñandú`)
    await expect(page.locator("[name=slug]")).toHaveValue(`${workspace.tag}-nandu`)
    await page.getByRole("button", { name: `Save ${one}` }).click()
    await expect(page.getByText(`${one} created.`)).toBeVisible()
    await expect(row).toContainText("Ñandú")

    await row.getByRole("button", { name: "Edit" }).click()
    await page.locator("[name=name]").fill(`${workspace.tag} Zorro`)
    await page.getByText("English translation (optional)").click()
    await page.locator("[name=name_en]").fill("Fox")
    await page.getByRole("button", { name: `Save ${one}` }).click()
    await expect(page.getByText(`${one} updated.`)).toBeVisible()
    await expect(row).toContainText("Fox")

    const { data } = await admin
      .from(kind)
      .select("name, name_en, slug")
      .like("slug", `${workspace.tag}%`)
      .throwOnError()
    expect(data).toEqual([
      { name: `${workspace.tag} Zorro`, name_en: "Fox", slug: `${workspace.tag}-nandu` },
    ])
  })

  test(`an address already used by ${kind} is reported and can be corrected (TAXONOMY-2, TAXONOMY-3)`, async ({
    sellerPage: page,
    workspace,
  }) => {
    const slug = `${workspace.tag}-taken`
    await admin.from(kind).insert({ name: "Taken", name_en: "Taken", slug }).throwOnError()

    await page.goto(`/en/admin/${kind}`)
    await page.getByRole("button", { name: `New ${one}` }).click()
    await page.locator("[name=name]").fill(`${workspace.tag} Other`)
    await page.locator("[name=slug]").fill(slug)
    await page.getByRole("button", { name: `Save ${one}` }).click()
    await expect(page.getByText("This slug is already in use.")).toBeVisible()
    await expect(page.locator("[name=slug]")).toHaveValue(slug)

    await page.locator("[name=slug]").fill(`${slug}-2`)
    await page.getByRole("button", { name: `Save ${one}` }).click()
    await expect(page.getByText(`${one} created.`)).toBeVisible()
    await expect(page.getByRole("row", { name: `${slug}-2` })).toBeVisible()
  })

  test(`deleting from ${kind} warns about its items and keeps them (TAXONOMY-4, TAXONOMY-5)`, async ({
    sellerPage: page,
    workspace,
  }) => {
    const { data: term } = await admin
      .from(kind)
      .insert({ name: workspace.tag, name_en: "", slug: workspace.tag })
      .select()
      .single()
      .throwOnError()
    const item = await workspace.item("Lamp", kind === "categories" ? { category_id: term.id } : {})
    if (kind === "tags")
      await admin.from("item_tags").insert({ item_id: item.id, tag_id: term.id }).throwOnError()

    await page.goto(`/en/admin/${kind}`)
    const row = page.getByRole("row", { name: workspace.tag })
    await expect(row.getByRole("cell", { name: "1", exact: true })).toBeVisible()
    await row.getByRole("button", { name: "Delete" }).click()
    const dialog = page.getByRole("alertdialog")
    await expect(dialog).toContainText("is used by 1 item")
    await dialog.getByRole("button", { name: "Delete" }).click()
    await expect(page.getByText(`${one} deleted.`)).toBeVisible()
    await expect(row).toHaveCount(0)

    const { data: kept } = await admin
      .from("items")
      .select("category_id, item_tags(tag_id)")
      .eq("id", item.id)
      .single()
      .throwOnError()
    expect(kept).toEqual({ category_id: null, item_tags: [] })
  })
}
