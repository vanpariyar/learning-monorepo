import { StyleSheet, Pressable, Text } from 'react-native'

//themed components
import ThemedView from '../../components/ThemedView'
import Spacer from '../../components/Spacer'
import ThemedText from '../../components/ThemedText'
import { Link } from 'expo-router'
import { Colors } from '../../constants/Colors'
import ThemedButton from '../../components/ThemedButton'

const Login = () => {

    const handleSubmit = () => {
        console.log('Login Form Submitted')
    }

  return (
    <ThemedView style={styles.container}>
        <Spacer />
        <ThemedText title={true} style={styles.title}>
            Login To Your Account
        </ThemedText>

       <ThemedButton onPress={handleSubmit}>
            <Text style={ { color: "#f2f2f2" } }> Login </Text>
       </ThemedButton>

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
   }

})