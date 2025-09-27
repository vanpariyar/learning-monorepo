import { StyleSheet, Text } from 'react-native'

//themed components
import ThemedView from '../../components/ThemedView'
import Spacer from '../../components/Spacer'
import ThemedText from '../../components/ThemedText'
import ThemedButton from '../../components/ThemedButton'
import { Link } from 'expo-router'

const Register = () => {
    const handleSubmit = () => {
        console.log('Register Form Submitted')
    }
  return (
    <ThemedView style={styles.container}>
        <Spacer />
        <ThemedText title={true} style={styles.title}>
            Register For Account
        </ThemedText>


        <ThemedButton onPress={handleSubmit}>
            <Text style={ { color: "#f2f2f2" } }> Register </Text>
       </ThemedButton>

        <Spacer height={100}/>
        <Link href="/login" style={styles.link}>
            <ThemedText style={{ textAlign: "center" }}>Login Instead</ThemedText>
        </Link>
    </ThemedView>
  )
}

export default Register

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
    link: {
        marginVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'blue',
    }
})