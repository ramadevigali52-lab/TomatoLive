require("dotenv").config();

const prisma = require("../src/config/database");

async function main() {
    let restaurant = await prisma.restaurant.findFirst({
        where: {
            name: "Tomato Test Restaurant"
        }
    });

    if (!restaurant) {
        restaurant = await prisma.restaurant.create({
            data: {
                name: "Tomato Test Restaurant",
                address: "Hyderabad, Telangana",
                latitude: 17.385,
                longitude: 78.4867
            }
        });
    }

    console.log("Restaurant Created / Found Successfully!");
    console.log("Restaurant ID:", restaurant.id);
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });