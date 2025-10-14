import { Client, Account, Avatars } from "react-native-appwrite";

const client = new Client()
    .setProject("68d7e88d003a4d80d0da")
    .setPlatform("com.shriharicharitra");

export const account = new Account(client);
export const avatars = new Avatars(client);