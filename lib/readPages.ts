const PAGE_SIZE = 1000

export async function readPages<Row>(query: (from: number, to: number) => PromiseLike<{
    data: Row[] | null
    error: { message: string } | null
}>) {
    const rows: Row[] = []

    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await query(from, from + PAGE_SIZE - 1)
        if (error) throw new Error(error.message)
        if (!data?.length) return rows
        rows.push(...data)
        if (data.length < PAGE_SIZE) return rows
    }
}
