Chạy migrate theo từng schema

`Identity`
npx prisma db pull --schema=prisma/schemas/identity.prisma

`Generate prisma client`
`After running the two commands below, revert any changes made to the schema.prisma file.`
npx prisma db pull --schema=prisma/schemas/identity.prisma
npx prisma generate --schema=prisma/schemas/identity.prisma

npx prisma db pull --schema=prisma/schemas/personnel.prisma
npx prisma generate --schema=prisma/schemas/personnel.prisma

npx prisma db pull --schema=prisma/schemas/inventories.prisma
npx prisma generate --schema=prisma/schemas/inventories.prisma

npx prisma db pull --schema=prisma/schemas/sales.prisma
npx prisma generate --schema=prisma/schemas/sales.prisma

npx prisma db pull
npx prisma generate
