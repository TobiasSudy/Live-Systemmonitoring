import axios from 'axios';

export default axios.create({
    baseURL: 'http://localhost:9995',
    timeout: 5000,
})