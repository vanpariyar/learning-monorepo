import { StyleSheet, Text } from 'react-native'
import { useState } from 'react'

//themed components
import ThemedView from '../../components/ThemedView'
import Spacer from '../../components/Spacer'
import ThemedText from '../../components/ThemedText'
import { Link } from 'expo-router'
import { Colors } from '../../constants/Colors'
import ThemedButton from '../../components/ThemedButton'
import ThemedTextInput from '../../components/ThemedTextInput'
import { useUser } from '../../hooks/useUser'

const Login = () => {

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [ error, setError ] = useState(null);

    const { login } = useUser()

    const handleSubmit = async () => {
        setError(null);

        try { 
            await login( email, password );
        } catch (error) { 
            setError(error.message);
        }
    }

  return (
    <ThemedView style={styles.container}>
        <ThemedText title={true} style={styles.title}>
            Login To Your Account
        </ThemedText>
        <Spacer />

        <ThemedTextInput 
            style={{ width: '80%', marginBottom: 20 }}
            keyboardType="email-address"
            placeholder="Email"
            onChangeText={setEmail}
            value={email}
        />

        <ThemedTextInput 
            style={{ width: '80%', marginBottom: 20 }}
            placeholder="Password"
            onChangeText={setPassword}
            value={password}
            secureTextEntry={true}
        />

       <ThemedButton onPress={handleSubmit}>
            <Text style={ { color: "#f2f2f2" } }> Login </Text>
       </ThemedButton>

        <Spacer/>
        { error && <ThemedText style={styles.error}>{error}</ThemedText> }

        <Spacer height={100}/>

        <Link href="/register" style={styles.link}>
            <ThemedText style={{ textAlign: "center" }}>Register Instead</ThemedText>
        </Link>
        <Link href="/" style={styles.link}>
        <ThemedText>Home</ThemedText>
      </Link>
    </ThemedView>
  )
}

export default Login

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
   btn:{
    backgroundColor: Colors.primary,
    padding: 15,
    borderRadius: 5,
   },
   pressed: {
    opacity: 0.8
   },
   error: {
    color: Colors.warning,
    padding: 10,
    backgroundColor: '#f5c1c8',
    borderColor: Colors.warning,
    borderWidth: 1,
    borderRadius: 6,
    marginHorizontal: 10,
  }
})