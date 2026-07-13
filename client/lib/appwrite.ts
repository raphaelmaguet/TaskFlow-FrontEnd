import { Client, Account } from 'appwrite'

const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID

if (!endpoint || !projectId) {
  throw new Error('Variables VITE_APPWRITE_ENDPOINT et VITE_APPWRITE_PROJECT_ID requises')
}

export const appwriteClient = new Client().setEndpoint(endpoint).setProject(projectId)
export const account = new Account(appwriteClient)
