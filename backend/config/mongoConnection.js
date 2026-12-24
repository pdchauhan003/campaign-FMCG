import mg from 'mongoose'

const mongoConnection=async()=>{
    try{
        await mg.connect(process.env.MONGO_URI)
        console.log('database connected successfully...')
    }
    catch(error){
        console.log('error whicle mongo db connection',error)
        throw error;
    }
}

export default mongoConnection;